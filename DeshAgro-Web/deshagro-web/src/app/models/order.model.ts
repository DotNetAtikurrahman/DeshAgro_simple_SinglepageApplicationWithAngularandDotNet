export interface Customer {
  customerId: number;
  shopName: string;
  phone: string;
  area: string;
}

export interface Product {
  productId: number;
  name: string;
  unit: string;
  unitPrice: number;
  stockQty: number;
}

export interface OrderItemDto {
  productId: number;
  quantity: number;
  unitPrice: number;
}

export interface OrderUpsertDto {
  orderId: number;
  invoiceNo: string;
  customerId: number;
  orderDate: string;
  status: string;
  paidAmount: number;
  items: OrderItemDto[];
}

export interface OrderSummary {
  orderId: number;
  invoiceNo: string;
  orderDate: string;
  status: string;
  customerId: number;
  shopName: string;
  phone: string;
  area: string;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
}
