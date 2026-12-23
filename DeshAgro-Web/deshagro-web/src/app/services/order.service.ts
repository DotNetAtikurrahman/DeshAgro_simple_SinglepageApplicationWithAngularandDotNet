import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Customer, OrderSummary, OrderUpsertDto, Product } from '../models/order.model';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private http = inject(HttpClient);
  private baseUrl = '/api/orders';

  getLookups(): Observable<{ customers: Customer[]; products: Product[] }> {
    return this.http.get<{ customers: Customer[]; products: Product[] }>(`${this.baseUrl}/lookups`);
  }

  getOrders(search = ''): Observable<OrderSummary[]> {
    const params = search ? new HttpParams().set('search', search) : undefined;
    return this.http.get<OrderSummary[]>(this.baseUrl, { params });
  }

  getOrderById(id: number | string): Observable<OrderUpsertDto> {
    return this.http.get<OrderUpsertDto>(`${this.baseUrl}/${id}`);
  }

  saveOrder(payload: OrderUpsertDto): Observable<{ orderId: number }> {
    return this.http.post<{ orderId: number }>(`${this.baseUrl}/save`, payload);
  }

  deleteOrder(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
