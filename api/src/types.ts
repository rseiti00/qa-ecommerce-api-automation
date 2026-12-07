export type Currency = 'BRL';
export type OrderStatus = 'confirmed' | 'cancelled';
export type PaymentMethod = 'pix' | 'credit_card' | 'boleto';

export interface UserRecord {
  id: number;
  username: string;
  name: string;
  passwordHash: string;
  createdAt: string;
}

export interface PublicUser {
  id: number;
  username: string;
  name: string;
  createdAt: string;
}

export interface Product {
  id: number;
  title: string;
  description: string;
  category: string;
  priceInCents: number;
  stock: number;
}

export interface CartItemResponse {
  productId: number;
  title: string;
  quantity: number;
  unitPriceInCents: number;
  totalInCents: number;
  stock: number;
}

export interface CartResponse {
  userId: number;
  items: CartItemResponse[];
  totalItems: number;
  subtotalInCents: number;
  currency: Currency;
}

export interface Coupon {
  code: string;
  percentOff: number;
  minimumSubtotalInCents: number;
}

export interface OrderItem {
  productId: number;
  title: string;
  quantity: number;
  unitPriceInCents: number;
  totalInCents: number;
}

export interface Order {
  id: number;
  userId: number;
  status: OrderStatus;
  items: OrderItem[];
  subtotalInCents: number;
  discountInCents: number;
  totalInCents: number;
  currency: Currency;
  couponCode?: string;
  paymentMethod: PaymentMethod;
  createdAt: string;
  cancelledAt?: string;
}

export interface IdempotencyRecord {
  requestHash: string;
  orderId: number;
}
