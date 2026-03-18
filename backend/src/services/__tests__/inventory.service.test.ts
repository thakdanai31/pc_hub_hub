import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as inventoryService from '../inventory.service.js';
import { prisma } from '../../lib/prisma.js';

vi.mock('../../lib/prisma.js', () => ({
  prisma: {
    $transaction: vi.fn((callback) => callback(prisma)),
    product: { findUnique: vi.fn(), updateMany: vi.fn(), update: vi.fn() },
    inventoryTransaction: { create: vi.fn(), findMany: vi.fn(), count: vi.fn() },
  },
}));

describe('InventoryService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('createTransaction', () => {
    const mockInput = {
      productId: 'prod-1',
      type: 'RESTOCK' as const,
      quantity: 10,
      note: 'Initial restock',
    };

    it('should restock successfully (Happy Path - Stock In)', async () => {
      (prisma.product.findUnique as any).mockResolvedValue({ id: 'prod-1', sku: 'SKU1', name: 'Product 1', stockQty: 0 });
      (prisma.product.updateMany as any).mockResolvedValue({ count: 1 });
      (prisma.inventoryTransaction.create as any).mockResolvedValue({ id: 'tx-1', ...mockInput });

      const result = await inventoryService.createTransaction(mockInput);

      expect(prisma.product.updateMany).toHaveBeenCalledWith(expect.objectContaining({
        where: { id: 'prod-1' } // RESTOCK doesn't need gte check
      }));
      expect(result.id).toBe('tx-1');
    });

    it('should decrease stock successfully (Happy Path - Stock Out)', async () => {
      const outInput = { ...mockInput, type: 'ADJUSTMENT_OUT' as const };
      (prisma.product.findUnique as any).mockResolvedValue({ id: 'prod-1', name: 'Product 1', stockQty: 20 });
      (prisma.product.updateMany as any).mockResolvedValue({ count: 1 });
      (prisma.inventoryTransaction.create as any).mockResolvedValue({ id: 'tx-2', ...outInput });

      const result = await inventoryService.createTransaction(outInput);

      expect(prisma.product.updateMany).toHaveBeenCalledWith(expect.objectContaining({
        where: expect.objectContaining({
          id: 'prod-1',
          stockQty: { gte: 10 }
        })
      }));
      expect(result.id).toBe('tx-2');
    });

    it('should throw error if stock is insufficient for adjustment out (Edge Case)', async () => {
      const outInput = { ...mockInput, type: 'ADJUSTMENT_OUT' as const, quantity: 100 };
      (prisma.product.findUnique as any).mockResolvedValue({ id: 'prod-1', name: 'Product 1', stockQty: 50 });
      (prisma.product.updateMany as any).mockResolvedValue({ count: 0 }); // Failed gte: 100 check

      await expect(inventoryService.createTransaction(outInput))
        .rejects.toThrow(/Insufficient stock for "Product 1"/);
    });

    it('should throw error if product not found (Edge Case)', async () => {
      (prisma.product.findUnique as any).mockResolvedValue(null);

      await expect(inventoryService.createTransaction(mockInput)).rejects.toThrow('Product not found');
    });
  });
});
