import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from './api-client.service';
import { Address } from '../models/domain.models';
import { AddressPayload } from './customer.service';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private readonly api = inject(ApiClientService);

  getAddresses(): Observable<Address[]> {
    return this.api.get<Address[]>('/users/addresses');
  }

  createAddress(payload: AddressPayload): Observable<Address> {
    return this.api.post<Address>('/users/addresses', payload);
  }

  updateAddress(id: string, payload: Partial<AddressPayload>): Observable<Address> {
    return this.api.put<Address>(`/users/addresses/${id}`, payload);
  }

  deleteAddress(id: string): Observable<{ message: string }> {
    return this.api.delete<{ message: string }>(`/users/addresses/${id}`);
  }
}
