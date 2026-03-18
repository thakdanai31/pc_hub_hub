import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from './api-client.service';
import { PaginatedData } from '../models/api.models';
import { 
  OrderSummary, 
  CheckoutPayload, 
  OrderQuery, 
  OrderStatus 
} from '../models/domain.models';

@Injectable({
  providedIn: 'root'
})
export class OrderService {
  private readonly api = inject(ApiClientService);

  /** Customer: Shopping Flow */
  checkout(payload: CheckoutPayload): Observable<OrderSummary> {
    return this.api.post<OrderSummary>('/orders/checkout', payload);
  }

  getMyOrders(query: OrderQuery = {}): Observable<PaginatedData<OrderSummary>> {
    return this.api.getPaginated<OrderSummary>('/orders/my', query);
  }

  getMyOrderById(id: string): Observable<OrderSummary> {
    return this.api.get<OrderSummary>(`/orders/my/${id}`);
  }

  /** Staff/Admin: Order Management */
  getAllOrders(query: OrderQuery = {}): Observable<PaginatedData<OrderSummary>> {
    return this.api.getPaginated<OrderSummary>('/orders', query);
  }

  getOrderDetail(id: string): Observable<OrderSummary> {
    return this.api.get<OrderSummary>(`/orders/${id}`);
  }

  updateStatus(id: string, status: OrderStatus): Observable<OrderSummary> {
    return this.api.patch<OrderSummary>(`/orders/${id}/status`, { status });
  }
}
