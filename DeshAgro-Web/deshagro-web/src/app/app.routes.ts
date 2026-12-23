import { Routes } from '@angular/router';
import { OrderForm } from './orders/order-form';
import { OrderList } from './orders/order-list';

export const routes: Routes = [
  { path: '', component: OrderList },
  { path: 'orders/new', component: OrderForm },
  { path: 'orders/:id/edit', component: OrderForm },
  { path: '**', redirectTo: '' },
];
