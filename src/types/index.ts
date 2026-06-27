export type Role = "ADMIN" | "WAITER" | "CASHIER" | "COOK";
export type TableStatus = "FREE" | "BUSY";
export type OrderStatus = "NEW" | "PREPARING" | "READY" | "DELIVERED" | "PAID";
export type OrderType = "DINE_IN" | "TAKEAWAY";
export type PaymentType = "CASH" | "CARD" | "CLICK" | "PAYME";

export interface User {
  id: number;
  name: string;
  phone?: string;
  login: string;
  role: Role;
  isActive: boolean;
  createdAt?: string;
  tenantSlug?: string;
}

export interface Table {
  id: number;
  number: number;
  status: TableStatus;
}

export interface Category {
  id: number;
  name: string;
  _count?: { products: number };
}

export interface Product {
  id: number;
  name: string;
  price: number;
  image?: string;
  description?: string;
  isActive: boolean;
  categoryId: number;
  category?: Category;
  createdAt?: string;
}

export interface OrderItem {
  id: number;
  productId: number;
  product?: { id: number; name: string };
  quantity: number;
  price: number;
  totalPrice: number;
}

export interface Order {
  id: number;
  orderType: OrderType;
  tableId?: number | null;
  table?: Table | null;
  note?: string | null;
  waiterId: number;
  waiter?: { id: number; name: string };
  status: OrderStatus;
  totalAmount: number;
  createdAt: string;
  items: OrderItem[];
  payment?: Payment;
}

export interface Payment {
  id: number;
  orderId: number;
  order?: Order;
  amount: number;
  paymentType: PaymentType;
  createdAt: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}
