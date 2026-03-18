import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from './api-client.service';
import { PaginatedData } from '../models/api.models';
import { 
  ProductCard, 
  ProductDetail, 
  ProductFilters, 
  ProductPayload, 
  ProductAttribute,
  Category,
  Brand
} from '../models/domain.models';

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private readonly api = inject(ApiClientService);

  /** Public: Search & Browse */
  getProducts(filters: ProductFilters = {}): Observable<PaginatedData<ProductCard>> {
    return this.api.getPaginated<ProductCard>('/products', filters);
  }

  getProductById(id: string): Observable<ProductDetail> {
    return this.api.get<ProductDetail>(`/products/${id}`);
  }

  getProductBySlug(slug: string): Observable<ProductDetail> {
    return this.api.get<ProductDetail>(`/products/slug/${slug}`);
  }

  /** Staff/Admin: CRUD */
  create(payload: ProductPayload): Observable<ProductDetail> {
    // ✨ แก้ไข: แปลงข้อมูลให้ตรงกับที่ Backend (Prisma) ต้องการ
    const formattedPayload = this.formatPayload(payload);
    return this.api.post<ProductDetail>('/products', formattedPayload);
  }

  update(id: string, payload: Partial<ProductPayload>): Observable<ProductDetail> {
    // ✨ แก้ไข: แปลงข้อมูลก่อน Update เช่นกัน
    const formattedPayload = this.formatPayload(payload as ProductPayload);
    return this.api.put<ProductDetail>(`/products/${id}`, formattedPayload);
  }

  delete(id: string): Observable<{ message: string }> {
    return this.api.delete<{ message: string }>(`/products/${id}`);
  }

  /** Product Images & Attributes */
  uploadImage(id: string, file: File, isPrimary: boolean): Observable<object> {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('isPrimary', String(isPrimary));
    return this.api.post<object>(`/products/${id}/images`, formData);
  }

  removeImage(id: string, imageId: string): Observable<{ message: string }> {
    return this.api.delete<{ message: string }>(`/products/${id}/images/${imageId}`);
  }

  updateAttributes(id: string, attributes: ProductAttribute[]): Observable<ProductAttribute[]> {
    return this.api.put<ProductAttribute[]>(`/products/${id}/attributes`, { attributes });
  }

  getCategories(): Observable<Category[]> {
    return this.api.get<Category[]>('/categories');
  }

  getBrands(): Observable<Brand[]> {
    return this.api.get<Brand[]>('/brands');
  }

  /** 🛠️ Helper: จัดการแปลงข้อมูลก่อนส่งไป Backend */
  private formatPayload(payload: any): any {
    return {
      ...payload,
      // 1. แปลงค่าตัวเลขให้ชัวร์ (ป้องกัน Error 500 จาก Type Mismatch)
      price: Number(payload.price || 0),
      stockQty: Number(payload.stockQty || 0),
      
      // 2. Map ฟิลด์ warrantyMonths (จากหน้าจอ) ไปให้ Backend
      // ใช้ชื่อ warrantyMonths ส่งไปเพื่อให้ Prisma ใน Backend รู้จักทันที
      warrantyMonths: Number(payload.warrantyMonths || 0),
      
      // 3. กำหนดค่าเริ่มต้นให้ isActive ถ้าไม่มีส่งมา
      isActive: payload.isActive !== undefined ? payload.isActive : true
    };
  }
}