import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from './api-client.service';
import { PaginatedData } from '../models/api.models';
import { 
  InventoryTransaction, 
  InventoryQuery, 
  InventoryTransactionPayload, 
  ProductCard 
} from '../models/domain.models';

@Injectable({
  providedIn: 'root'
})
export class InventoryService {
  private readonly api = inject(ApiClientService);

  /** Staff: Inventory Operations */
  getTransactions(query: InventoryQuery = {}): Observable<PaginatedData<InventoryTransaction>> {
    return this.api.getPaginated<InventoryTransaction>('/inventory', query);
  }

  createTransaction(payload: InventoryTransactionPayload): Observable<InventoryTransaction> {
    return this.api.post<InventoryTransaction>('/inventory', payload);
  }

  getLowStock(threshold = 10): Observable<Array<Pick<ProductCard, 'id' | 'sku' | 'name' | 'stockQty'>>> {
    return this.api.get<Array<Pick<ProductCard, 'id' | 'sku' | 'name' | 'stockQty'>>>(
      '/inventory/low-stock', 
      { threshold }
    );
  }
}
