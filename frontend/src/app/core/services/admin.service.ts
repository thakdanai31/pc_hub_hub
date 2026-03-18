import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";
import type { PaginatedData } from "../models/api.models";
import type {
  Brand,
  Category,
  InventoryTransaction,
  InventoryTransactionType,
  OrderStatus,
  OrderSummary,
  PaymentDetail,
  PaymentMethod,
  PaymentStatus,
  ProductAttribute,
  ProductCard,
  ProductDetail,
  UserProfile,
  Coupon,
} from "../models/domain.models";
import { ApiClientService } from "./api-client.service";
import type { ProductFilters } from "./catalog.service";

export interface ProductPayload {
  sku: string;
  name: string;
  description?: string;
  price: number;
  stockQty: number;
  warrantyMonths: number;
  isActive: boolean;
  categoryId: string;
  brandId: string;
  attributes?: ProductAttribute[];
}

@Injectable({
  providedIn: "root",
})
export class AdminService {
  private readonly api = inject(ApiClientService);

  getProducts(filters: ProductFilters = {}): Observable<PaginatedData<ProductCard>> {
    const cleanFilters: any = { ...filters };
    if (filters.page) cleanFilters.page = Number(filters.page);
    if (filters.limit) cleanFilters.limit = Number(filters.limit);
    return this.api.getPaginated<ProductCard>("/products", cleanFilters);
  }

  getProduct(productId: string): Observable<ProductDetail> {
    return this.api.get<ProductDetail>(`/products/${productId}`);
  }

  createProduct(payload: ProductPayload): Observable<ProductDetail> {
    return this.api.post<ProductDetail>("/products", payload);
  }

  updateProduct(productId: string, payload: Partial<ProductPayload>): Observable<ProductDetail> {
    return this.api.put<ProductDetail>(`/products/${productId}`, payload);
  }

  deleteProduct(productId: string, force: boolean = false): Observable<{ message: string }> {
    return this.api.delete<{ message: string }>(`/products/${productId}?force=${force}`);
  }

  // --- Coupons ---
  getCoupons(): Observable<Coupon[]> {
    return this.api.get<Coupon[]>("/coupons");
  }

  createCoupon(payload: { code: string; discountPct: number; expiryDate: string }): Observable<Coupon> {
    return this.api.post<Coupon>("/coupons", payload);
  }

  toggleCoupon(id: string, isActive: boolean): Observable<Coupon> {
    return this.api.patch<Coupon>(`/coupons/${id}/status`, { isActive });
  }

  deleteCoupon(id: string): Observable<{ message: string }> {
    return this.api.delete<{ message: string }>(`/coupons/${id}`);
  }

  uploadProductImage(
    productId: string,
    file: File,
    isPrimary: boolean,
  ): Observable<object> {
    const formData = new FormData();
    formData.append("image", file);
    formData.append("isPrimary", String(isPrimary));
    return this.api.post<object>(`/products/${productId}/images`, formData);
  }

  updateProductAttributes(
    productId: string,
    attributes: ProductAttribute[],
  ): Observable<ProductAttribute[]> {
    return this.api.put<ProductAttribute[]>(
      `/products/${productId}/attributes`,
      { attributes },
    );
  }

  getCategories(): Observable<Category[]> {
    return this.api.get<Category[]>("/categories");
  }

  createCategory(payload: {
    name: string;
    description?: string;
  }): Observable<Category> {
    return this.api.post<Category>("/categories", payload);
  }

  updateCategory(
    categoryId: string,
    payload: { name?: string; description?: string | null },
  ): Observable<Category> {
    return this.api.put<Category>(`/categories/${categoryId}`, payload);
  }

  deleteCategory(categoryId: string): Observable<{ message: string }> {
    return this.api.delete<{ message: string }>(`/categories/${categoryId}`);
  }

  getBrands(): Observable<Brand[]> {
    return this.api.get<Brand[]>("/brands");
  }

  createBrand(payload: {
    name: string;
    description?: string;
    website?: string;
  }): Observable<Brand> {
    return this.api.post<Brand>("/brands", payload);
  }

  updateBrand(
    brandId: string,
    payload: { name?: string; description?: string | null; website?: string | null },
  ): Observable<Brand> {
    return this.api.put<Brand>(`/brands/${brandId}`, payload);
  }

  deleteBrand(brandId: string): Observable<{ message: string }> {
    return this.api.delete<{ message: string }>(`/brands/${brandId}`);
  }

  getOrders(query?: {
    page?: number;
    limit?: number;
    status?: OrderStatus;
  }): Observable<PaginatedData<OrderSummary>> {
    const cleanQuery: any = {};
    if (query) {
      if (query.page) cleanQuery.page = Number(query.page);
      if (query.limit) cleanQuery.limit = Number(query.limit);
      if (query.status) cleanQuery.status = query.status;
    }
    return this.api.getPaginated<OrderSummary>("/orders", cleanQuery);
  }

  getOrder(orderId: string): Observable<OrderSummary> {
    return this.api.get<OrderSummary>(`/orders/${orderId}`);
  }

  updateOrderStatus(orderId: string, status: OrderStatus, trackingNumber?: string): Observable<OrderSummary> {
    return this.api.patch<OrderSummary>(`/orders/${orderId}/status`, { status, trackingNumber });
  }

  getPayments(query?: {
    page?: number;
    limit?: number;
    status?: PaymentStatus;
    method?: PaymentMethod;
  }): Observable<PaginatedData<PaymentDetail>> {
    const cleanQuery: any = {};
    if (query) {
      if (query.page) cleanQuery.page = Number(query.page);
      if (query.limit) cleanQuery.limit = Number(query.limit);
      if (query.status) cleanQuery.status = query.status;
      if (query.method) cleanQuery.method = query.method;
    }
    return this.api.getPaginated<PaymentDetail>("/payments", cleanQuery);
  }

  getPayment(paymentId: string): Observable<PaymentDetail> {
    return this.api.get<PaymentDetail>(`/payments/${paymentId}`);
  }

  reviewPayment(
    paymentId: string,
    action: "APPROVE" | "REJECT",
    reviewNote?: string,
  ): Observable<PaymentDetail> {
    return this.api.post<PaymentDetail>(`/payments/${paymentId}/review`, {
      action,
      reviewNote,
    });
  }

  markCodPaid(paymentId: string, note?: string): Observable<PaymentDetail> {
    return this.api.post<PaymentDetail>(`/payments/${paymentId}/cod-paid`, {
      note,
    });
  }

  getInventory(query?: {
    page?: number;
    limit?: number;
    productId?: string;
    type?: InventoryTransactionType;
  }): Observable<PaginatedData<InventoryTransaction>> {
    const cleanQuery: any = {};
    if (query) {
      if (query.page) cleanQuery.page = Number(query.page);
      if (query.limit) cleanQuery.limit = Number(query.limit);
      if (query.productId) cleanQuery.productId = query.productId;
      if (query.type) cleanQuery.type = query.type;
    }
    return this.api.getPaginated<InventoryTransaction>("/inventory", cleanQuery);
  }

  getLowStock(
    threshold = 10,
  ): Observable<Array<Pick<ProductCard, "id" | "sku" | "name" | "stockQty">>> {
    return this.api.get<Array<Pick<ProductCard, "id" | "sku" | "name" | "stockQty">>>(
      "/inventory/low-stock",
      { threshold: Number(threshold) }
    );
  }

  createInventoryTransaction(payload: {
    productId: string;
    type: Exclude<InventoryTransactionType, "SALE">;
    quantity: number;
    note?: string;
  }): Observable<InventoryTransaction> {
    return this.api.post<InventoryTransaction>("/inventory", payload);
  }

  getUsers(query?: {
    page?: number;
    limit?: number;
    role?: "ADMIN" | "STAFF" | "CUSTOMER";
  }): Observable<PaginatedData<UserProfile>> {
    const cleanQuery: any = {};
    if (query) {
      if (query.page) cleanQuery.page = Number(query.page);
      if (query.limit) cleanQuery.limit = Number(query.limit);
      if (query.role) cleanQuery.role = query.role;
    }
    return this.api.getPaginated<UserProfile>("/users", cleanQuery);
  }

  toggleUserActive(userId: string, isActive: boolean): Observable<UserProfile> {
    return this.api.patch<UserProfile>(`/users/${userId}/active`, { isActive });
  }

  // --- Warranty Claims ---
  getAllClaims(): Observable<any> {
    return this.api.get('/claims');
  }

  updateClaimStatus(claimId: string, status: string, adminNote?: string): Observable<any> {
    return this.api.patch(`/claims/${claimId}/status`, { status, adminNote });
  }
}
