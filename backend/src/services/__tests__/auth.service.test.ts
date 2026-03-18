import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as authService from '../auth.service.js';
import { prisma } from '../../lib/prisma.js';
import { hashPassword, verifyPassword } from '../../lib/password.js';
import { signAccessToken } from '../../lib/jwt.js';

// Mock everything needed
vi.mock('../../lib/prisma.js', () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  },
}));

vi.mock('../../lib/password.js', () => ({
  hashPassword: vi.fn().mockResolvedValue('hashed-password'),
  verifyPassword: vi.fn(),
}));

vi.mock('../../lib/jwt.js', () => ({
  signAccessToken: vi.fn().mockReturnValue('mock-access-token'),
  verifyRefreshToken: vi.fn(),
  hashToken: vi.fn().mockReturnValue('mock-token-hash'),
}));

vi.mock('../token.service.js', () => ({
  createRefreshToken: vi.fn().mockResolvedValue('mock-refresh-token'),
  validateRefreshTokenHash: vi.fn(),
  revokeRefreshToken: vi.fn(),
  revokeAllUserTokens: vi.fn(),
}));

describe('AuthService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('register', () => {
    it('should register a new customer successfully (Happy Path)', async () => {
      const mockInput = {
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@example.com',
        password: 'Password123',
        phone: '0812345678',
      };

      (prisma.user.findUnique as any).mockResolvedValue(null);
      (prisma.user.create as any).mockResolvedValue({
        id: 'user-123',
        ...mockInput,
        role: 'CUSTOMER',
        isActive: true,
        createdAt: new Date(),
      });

      const result = await authService.register(mockInput);

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: mockInput.email },
      });
      expect(hashPassword).toHaveBeenCalledWith(mockInput.password);
      expect(result.user.email).toBe(mockInput.email);
      expect(result.tokens.accessToken).toBe('mock-access-token');
      expect(result.tokens.refreshToken).toBe('mock-refresh-token');
    });

    it('should throw conflict error if email already exists (Edge Case)', async () => {
      const mockInput = {
        firstName: 'John',
        lastName: 'Doe',
        email: 'exists@example.com',
        password: 'Password123',
      };

      (prisma.user.findUnique as any).mockResolvedValue({ id: 'existing-id' });

      await expect(authService.register(mockInput)).rejects.toThrow('Email is already registered');
    });
  });

  describe('login', () => {
    it('should login successfully with valid credentials (Happy Path)', async () => {
      const mockInput = {
        email: 'test@example.com',
        password: 'Password123',
      };

      const mockUser = {
        id: 'user-123',
        email: 'test@example.com',
        passwordHash: 'hashed-password',
        role: 'CUSTOMER',
        isActive: true,
        firstName: 'Test',
        lastName: 'User',
        phone: null,
        createdAt: new Date(),
      };

      (prisma.user.findUnique as any).mockResolvedValue(mockUser);
      (verifyPassword as any).mockResolvedValue(true);

      const result = await authService.login(mockInput);

      expect(result.user.email).toBe(mockUser.email);
      expect(result.tokens.accessToken).toBe('mock-access-token');
    });

    it('should throw unauthorized if password is wrong (Edge Case)', async () => {
      const mockInput = {
        email: 'test@example.com',
        password: 'WrongPassword',
      };

      (prisma.user.findUnique as any).mockResolvedValue({ id: '1', passwordHash: 'hash', isActive: true });
      (verifyPassword as any).mockResolvedValue(false);

      await expect(authService.login(mockInput)).rejects.toThrow('Invalid email or password');
    });

    it('should throw forbidden if account is deactivated (Edge Case)', async () => {
      (prisma.user.findUnique as any).mockResolvedValue({ id: '1', isActive: false });

      await expect(authService.login({ email: 'inactive@example.com', password: 'any' }))
        .rejects.toThrow('Account has been deactivated');
    });
  });
});
