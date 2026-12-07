import type { APIRequestContext } from '@playwright/test';
import type {
  AddCartItemPayload,
  ApiErrorResponse,
  AuthResponse,
  Cart,
  CheckoutPayload,
  HealthResponse,
  LoginPayload,
  Order,
  OrderListResponse,
  Product,
  ProductListParams,
  ProductListResponse,
  PublicUser,
  RegisterPayload,
  UpdateCartItemPayload,
} from './checkout-api.types';

export interface CheckoutApiResponse<T> {
  status: number;
  headers: Record<string, string>;
  body: T;
}

export interface RequestOptions {
  /** `null` remove o token do client; omitido usa o token atual. */
  token?: string | null;
  idempotencyKey?: string;
  headers?: Record<string, string>;
}

interface SendOptions extends RequestOptions {
  body?: unknown;
  rawBody?: string;
}

/**
 * Encapsula as chamadas HTTP do serviço local de checkout.
 *
 * O client não faz asserções: ele devolve status, headers e corpo tipado.
 * Quem decide o que é sucesso ou erro é o teste, mantendo as expectativas
 * explícitas no spec.
 */
export class CheckoutApiClient {
  constructor(
    private readonly request: APIRequestContext,
    private readonly baseURL: string,
    private readonly token?: string
  ) {}

  /** Cria uma cópia do client com outro token, sem alterar o original. */
  withToken(token?: string): CheckoutApiClient {
    return new CheckoutApiClient(this.request, this.baseURL, token);
  }

  health(): Promise<CheckoutApiResponse<HealthResponse>> {
    return this.send('GET', '/health');
  }

  /** Restaura o seed e limpa carrinhos, pedidos e tokens. */
  reset(): Promise<CheckoutApiResponse<void>> {
    return this.send('POST', '/__test__/reset', { token: null });
  }

  register(
    payload: RegisterPayload
  ): Promise<CheckoutApiResponse<AuthResponse | ApiErrorResponse>> {
    return this.send('POST', '/auth/register', { body: payload, token: null });
  }

  login(
    payload: LoginPayload
  ): Promise<CheckoutApiResponse<AuthResponse | ApiErrorResponse>> {
    return this.send('POST', '/auth/login', { body: payload, token: null });
  }

  me(
    options: RequestOptions = {}
  ): Promise<CheckoutApiResponse<PublicUser | ApiErrorResponse>> {
    return this.send('GET', '/auth/me', options);
  }

  logout(options: RequestOptions = {}): Promise<CheckoutApiResponse<void>> {
    return this.send('POST', '/auth/logout', options);
  }

  listProducts(
    params: ProductListParams = {}
  ): Promise<CheckoutApiResponse<ProductListResponse | ApiErrorResponse>> {
    const search = new URLSearchParams();

    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined) {
        search.set(key, String(value));
      }
    }

    const query = search.size > 0 ? `?${search.toString()}` : '';

    return this.send('GET', `/products${query}`);
  }

  getProduct(
    id: number | string
  ): Promise<CheckoutApiResponse<Product | ApiErrorResponse>> {
    return this.send('GET', `/products/${id}`);
  }

  getCart(): Promise<CheckoutApiResponse<Cart | ApiErrorResponse>> {
    return this.send('GET', '/cart');
  }

  addItem(
    payload: AddCartItemPayload
  ): Promise<CheckoutApiResponse<Cart | ApiErrorResponse>> {
    return this.send('POST', '/cart/items', { body: payload });
  }

  updateItem(
    productId: number | string,
    payload: UpdateCartItemPayload
  ): Promise<CheckoutApiResponse<Cart | ApiErrorResponse>> {
    return this.send('PATCH', `/cart/items/${productId}`, { body: payload });
  }

  removeItem(productId: number | string): Promise<CheckoutApiResponse<void>> {
    return this.send('DELETE', `/cart/items/${productId}`);
  }

  clearCart(): Promise<CheckoutApiResponse<void>> {
    return this.send('DELETE', '/cart');
  }

  checkout(
    payload: CheckoutPayload = {},
    options: RequestOptions = {}
  ): Promise<CheckoutApiResponse<Order | ApiErrorResponse>> {
    return this.send('POST', '/checkout', { ...options, body: payload });
  }

  listOrders(): Promise<CheckoutApiResponse<OrderListResponse | ApiErrorResponse>> {
    return this.send('GET', '/orders');
  }

  getOrder(
    id: number | string
  ): Promise<CheckoutApiResponse<Order | ApiErrorResponse>> {
    return this.send('GET', `/orders/${id}`);
  }

  cancelOrder(
    id: number | string
  ): Promise<CheckoutApiResponse<Order | ApiErrorResponse>> {
    return this.send('POST', `/orders/${id}/cancel`);
  }

  private async send<T>(
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    path: string,
    options: SendOptions = {}
  ): Promise<CheckoutApiResponse<T>> {
    const token =
      options.token === null ? undefined : options.token ?? this.token;
    const headers: Record<string, string> = { ...options.headers };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    if (options.idempotencyKey) {
      headers['Idempotency-Key'] = options.idempotencyKey;
    }

    const response = await this.request.fetch(`${this.baseURL}${path}`, {
      method,
      headers,
      data: options.rawBody ?? options.body,
      failOnStatusCode: false,
    });

    const text = await response.text();
    let body: unknown;

    if (text.length > 0) {
      try {
        body = JSON.parse(text);
      } catch {
        body = text;
      }
    }

    return {
      status: response.status(),
      headers: response.headers(),
      body: body as T,
    };
  }
}
