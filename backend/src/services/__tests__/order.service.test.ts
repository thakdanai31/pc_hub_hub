import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as orderService from '../order.service.js';
import { prisma } from '../../lib/prisma.js';

vi.mock('../../lib/prisma.js', () => ({
  prisma: {
    $transaction: vi.fn((callback) => callback(prisma)),
    userAddress: { findFirst: vi.fn() },
    cart: { findFirst: vi.fn(), updateMany: vi.fn() },
    purchaseOrder: { create: vi.fn(), findUnique: vi.fn(), findFirst: vi.fn(), count: vi.fn(), findMany: vi.fn(), update: vi.fn() },
    product: { updateMany: vi.fn(), findUnique: vi.fn(), update: vi.fn() },
    inventoryTransaction: { create: vi.fn() },
    orderItem: { findMany: vi.fn() },
    payment: { update: vi.fn() }
  },
}));

describe('OrderService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('checkout', () => {
    const mockUserId = 'user-123';
    const mockInput = {
      addressId: 'address-123',
      paymentMethod: 'COD' as const,
    };

    const mockAddress = {
      id: 'address-123',
      userId: mockUserId,
      recipientName: 'John Doe',
      recipientPhone: '0812345678',
      line1: '123 Street',
      line2: null,
      subDistrict: 'Sub',
      district: 'Dist',
      province: 'Prov',
      postalCode: '10110',
    };

    const mockCart = {
      id: 'cart-123',
      userId: mockUserId,
      status: 'ACTIVE',
      items: [
        {
          productId: 'prod-1',
          quantity: 2,
          unitPrice: 500,
          product: { id: 'prod-1', name: 'Product 1', sku: 'SKU1', isActive: true },
        },
      ],
    };

    it('should checkout successfully (Happy Path)', async () => {
      (prisma.userAddress.findFirst as any).mockResolvedValue(mockAddress);
      (prisma.cart.findFirst as any).mockResolvedValue(mockCart);
      (prisma.cart.updateMany as any).mockResolvedValue({ count: 1 });
      (prisma.purchaseOrder.create as any).mockResolvedValue({ id: 'order-123', orderNumber: 'PCH-2024-ABC' });
      (prisma.product.updateMany as any).mockResolvedValue({ count: 1 });

      const result = await orderService.checkout(mockUserId, mockInput);

      expect(prisma.$transaction).toHaveBeenCalled();
      expect(prisma.purchaseOrder.create).toHaveBeenCalled();
      expect(prisma.product.updateMany).toHaveBeenCalledWith(expect.objectContaining({
        where: expect.objectContaining({
          id: 'prod-1',
          stockQty: { gte: 2 }
        })
      }));
      expect(result.id).toBe('order-123');
    });

    it('should throw error if cart is empty (Edge Case)', async () => {
      (prisma.userAddress.findFirst as any).mockResolvedValue(mockAddress);
      (prisma.cart.findFirst as any).mockResolvedValue(null);

      await expect(orderService.checkout(mockUserId, mockInput)).rejects.toThrow('Cart is empty');
    });

    it('should throw error if stock is insufficient (Edge Case - Atomic Check)', async () => {
      (prisma.userAddress.findFirst as any).mockResolvedValue(mockAddress);
      (prisma.cart.findFirst as any).mockResolvedValue(mockCart);
      (prisma.cart.updateMany as any).mockResolvedValue({ count: 1 });
      (prisma.purchaseOrder.create as any).mockResolvedValue({ id: 'order-123', orderNumber: 'PCH-2024-ABC' });
      
      // Atomic stock update returns count 0 if stock < requested
      (prisma.product.updateMany as any).mockResolvedValue({ count: 0 });

      await expect(orderService.checkout(mockUserId, mockInput))
        .rejects.toThrow(/Stock changed for "Product 1"/);
    });

    it('should throw error if address not found (Edge Case)', async () => {
      (prisma.userAddress.findFirst as any).mockResolvedValue(null);

      await expect(orderService.checkout(mockUserId, mockInput)).rejects.toThrow('Shipping address not found');
    });
  });
});
