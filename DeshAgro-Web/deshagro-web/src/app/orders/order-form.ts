import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';
import { Customer, OrderItemDto, Product } from '../models/order.model';
import { OrderService } from '../services/order.service';

@Component({
  selector: 'app-order-form',
  imports: [DecimalPipe, RouterLink, ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <h1>{{ id() ? 'Edit order' : 'New order' }}</h1>
    <form [formGroup]="form" (ngSubmit)="save()">
      <div class="grid">
        <mat-form-field><mat-label>Invoice no</mat-label><input matInput formControlName="invoiceNo" maxlength="30"></mat-form-field>
        <mat-form-field><mat-label>Shop</mat-label>
          <mat-select formControlName="customerId">
            @for (c of customers(); track c.customerId) { <mat-option [value]="c.customerId">{{ c.shopName }} ({{ c.area }})</mat-option> }
          </mat-select>
        </mat-form-field>
        <mat-form-field><mat-label>Order date</mat-label><input matInput type="date" formControlName="orderDate"></mat-form-field>
        <mat-form-field><mat-label>Status</mat-label>
          <mat-select formControlName="status">
            @for (s of ['Pending', 'Delivered', 'Cancelled']; track s) { <mat-option [value]="s">{{ s }}</mat-option> }
          </mat-select>
        </mat-form-field>
        <mat-form-field><mat-label>Paid amount (BDT)</mat-label><input matInput type="number" formControlName="paidAmount"></mat-form-field>
      </div>

      <div class="head"><h2>Items</h2><button mat-stroked-button type="button" (click)="addItem()">Add item</button></div>
      <div formArrayName="items">
        @for (row of items.controls; track row; let i = $index) {
          <div class="row" [formGroupName]="i">
            <mat-form-field><mat-label>Product</mat-label>
              <mat-select formControlName="productId" (selectionChange)="setPrice(i, $event.value)">
                @for (p of products(); track p.productId) { <mat-option [value]="p.productId">{{ p.name }}</mat-option> }
              </mat-select>
            </mat-form-field>
            <mat-form-field><mat-label>Quantity</mat-label><input matInput type="number" formControlName="quantity"></mat-form-field>
            <mat-form-field><mat-label>Unit price</mat-label><input matInput type="number" formControlName="unitPrice"></mat-form-field>
            <div>
              <strong>৳ {{ (row.value.quantity ?? 0) * (row.value.unitPrice ?? 0) | number: '1.2-2' }}</strong>
              <button mat-button type="button" (click)="removeItem(i)" [disabled]="items.length === 1">Remove</button>
            </div>
          </div>
        }
      </div>

      <p><strong>Total: ৳ {{ total() | number: '1.2-2' }}</strong></p>
      <p><strong>Due: ৳ {{ due() | number: '1.2-2' }}</strong></p>
      @if (due() < 0) { <p role="alert">Paid amount is more than the total.</p> }
      <button mat-flat-button type="submit" [disabled]="form.invalid || due() < 0 || saving()">Save order</button>
      <a mat-button routerLink="/">Cancel</a>
    </form>
  `,
})
export class OrderForm implements OnInit {
  id = input<string>();
  private fb = inject(FormBuilder);
  private service = inject(OrderService);
  private router = inject(Router);

  customers = signal<Customer[]>([]);
  products = signal<Product[]>([]);
  saving = signal(false);

  form = this.fb.group({
    invoiceNo: ['', Validators.required],
    customerId: [null as number | null, Validators.required],
    // en-CA gives yyyy-MM-dd in local time (not UTC)
    orderDate: [new Date().toLocaleDateString('en-CA'), Validators.required],
    status: ['Pending', Validators.required],
    paidAmount: [0, [Validators.required, Validators.min(0)]],
    items: this.fb.array([this.createItem()]),
  });

  private value = toSignal(this.form.valueChanges, { initialValue: this.form.value });
  total = computed(() => (this.value().items ?? []).reduce((sum, i) => sum + (i?.quantity ?? 0) * (i?.unitPrice ?? 0), 0));
  due = computed(() => Math.round((this.total() - (this.value().paidAmount ?? 0)) * 100) / 100);

  get items() { return this.form.controls.items; }

  ngOnInit() {
    this.service.getLookups().subscribe((res) => {
      this.customers.set(res.customers);
      this.products.set(res.products);
    });
    const id = this.id();
    if (!id) return;
    this.service.getOrderById(id).subscribe((order) => {
      this.items.clear();
      order.items.forEach((i) => this.items.push(this.createItem(i)));
      this.form.patchValue({ ...order, orderDate: order.orderDate.substring(0, 10) });
    });
  }

  createItem(item?: OrderItemDto) {
    return this.fb.group({
      productId: [item?.productId ?? null, Validators.required],
      quantity: [item?.quantity ?? 1, [Validators.required, Validators.min(0.01)]],
      unitPrice: [item?.unitPrice ?? 0, [Validators.required, Validators.min(0)]],
    });
  }
  addItem() { this.items.push(this.createItem()); }
  removeItem(i: number) { this.items.removeAt(i); }
  setPrice(i: number, productId: number) {
    const product = this.products().find((p) => p.productId === productId);
    if (product) this.items.at(i).patchValue({ unitPrice: product.unitPrice });
  }

  save() {
    const v = this.form.getRawValue();
    this.saving.set(true);
    this.service.saveOrder({
      orderId: Number(this.id() ?? 0),
      invoiceNo: v.invoiceNo!,
      customerId: v.customerId!,
      orderDate: v.orderDate!,
      status: v.status!,
      paidAmount: v.paidAmount!,
      items: v.items as OrderItemDto[],
    }).subscribe({
      next: () => this.router.navigate(['/']),
      error: () => this.saving.set(false),
    });
  }
}
