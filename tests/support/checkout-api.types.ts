/**
 * Tipos das respostas do serviço local de checkout.
 *
 * Eles são declarados aqui de forma independente do código da API de propósito:
 * o teste valida o contrato observado via HTTP, e não importa os tipos do servidor.
 * Se a API mudar um campo, o teste deve continuar compilando e falhar em runtime.
 */

export type Currency = 'BRL';
export type OrderStatus = 'confirmed' | 'cancelled';
export type PaymentMethod = 'pix' | 'credit_card' | 'boleto';

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface HealthResponse {
  status: 'ok';
  service: string;
  timestamp: string;
}

export interface PublicUser {
  id: number;
  username: string;
  name: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: PublicUser;
}

export interface RegisterPayload {
  username: string;
  password: string;
  name?: string;
}

export interface LoginPayload {
  username: string;
  password: string;
}

export interface Product {
  id: number;
  title: string;
  description: string;
  category: string;
  priceInCents: number;
  stock: number;
}

export interface ProductListResponse {
  products: Product[];
  total: number;
  skip: number;
  limit: number;
}

export interface ProductListParams {
  search?: string;
  category?: string;
  limit?: number;
  skip?: number;
}

export interface CartItem {
  productId: number;
  title: string;
  quantity: number;
  unitPriceInCents: number;
  totalInCents: number;
  stock: number;
}

export interface Cart {
  userId: number;
  items: CartItem[];
  totalItems: number;
  subtotalInCents: number;
  currency: Currency;
}

export interface AddCartItemPayload {
  productId: number;
  quantity: number;
}

export interface UpdateCartItemPayload {
  quantity: number;
}

export interface CheckoutPayload {
  couponCode?: string;
  paymentMethod?: PaymentMethod | string;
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

export interface OrderListResponse {
  orders: Order[];
}
