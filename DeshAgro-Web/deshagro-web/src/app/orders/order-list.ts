import { DecimalPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { OrderSummary } from '../models/order.model';
import { OrderService } from '../services/order.service';

@Component({
  selector: 'app-order-list',
  imports: [DecimalPipe, RouterLink, MatButtonModule, MatFormFieldModule, MatInputModule, MatTableModule],
  template: `
    <div class="head">
      <h1>Orders</h1>
      <mat-form-field subscriptSizing="dynamic">
        <mat-label>Search invoice or shop</mat-label>
        <input matInput #q (input)="load(q.value)">
      </mat-form-field>
      <a mat-flat-button routerLink="/orders/new">New order</a>
    </div>
    <div class="wrap">
      <table mat-table [dataSource]="orders()">
        <ng-container matColumnDef="invoiceNo"><th mat-header-cell *matHeaderCellDef>Invoice</th><td mat-cell *matCellDef="let o">{{ o.invoiceNo }}</td></ng-container>
        <ng-container matColumnDef="shopName"><th mat-header-cell *matHeaderCellDef>Shop</th><td mat-cell *matCellDef="let o">{{ o.shopName }}</td></ng-container>
        <ng-container matColumnDef="totalAmount"><th mat-header-cell *matHeaderCellDef>Total</th><td mat-cell *matCellDef="let o">৳ {{ o.totalAmount | number: '1.2-2' }}</td></ng-container>
        <ng-container matColumnDef="dueAmount"><th mat-header-cell *matHeaderCellDef>Due</th><td mat-cell *matCellDef="let o">৳ {{ o.dueAmount | number: '1.2-2' }}</td></ng-container>
        <ng-container matColumnDef="status"><th mat-header-cell *matHeaderCellDef>Status</th><td mat-cell *matCellDef="let o">{{ o.status }}</td></ng-container>
        <ng-container matColumnDef="actions">
          <th mat-header-cell *matHeaderCellDef></th>
          <td mat-cell *matCellDef="let o">
            <a mat-button [routerLink]="['/orders', o.orderId, 'edit']">Edit</a>
            <button mat-button (click)="remove(o)">Delete</button>
          </td>
        </ng-container>
        <tr mat-header-row *matHeaderRowDef="columns"></tr>
        <tr mat-row *matRowDef="let row; columns: columns"></tr>
      </table>
    </div>
  `,
})
export class OrderList implements OnInit {
  private service = inject(OrderService);
  orders = signal<OrderSummary[]>([]);
  columns = ['invoiceNo', 'shopName', 'totalAmount', 'dueAmount', 'status', 'actions'];
  private search = '';

  ngOnInit() { this.load(); }
  load(search = this.search) {
    this.search = search;
    this.service.getOrders(search).subscribe((data) => {
      if (search === this.search) this.orders.set(data);
    });
  }
  remove(o: OrderSummary) {
    if (confirm(`Delete order ${o.invoiceNo}?`)) this.service.deleteOrder(o.orderId).subscribe(() => this.load());
  }
}
