import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { CreateCartPayload } from './public-api.types';

/**
 * Encapsula as chamadas HTTP da API pública.
 * Os testes continuam responsáveis pelas asserções de status e contrato.
 */
export class PublicApiClient {
  constructor(private readonly request: APIRequestContext) {}

  login(username: string, password: string): Promise<APIResponse> {
    return this.request.post('/auth/login', {
      data: { username, password },
    });
  }

  getCurrentUser(token: string): Promise<APIResponse> {
    return this.request.get('/auth/me', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  listProducts(limit = 10): Promise<APIResponse> {
    return this.request.get('/products', {
      params: { limit },
    });
  }

  searchProducts(query: string): Promise<APIResponse> {
    return this.request.get('/products/search', {
      params: { q: query },
    });
  }

  getProduct(id: number): Promise<APIResponse> {
    return this.request.get(`/products/${id}`);
  }

  createCart(payload: CreateCartPayload): Promise<APIResponse> {
    return this.request.post('/carts/add', {
      data: payload,
    });
  }

  getCartsByUser(userId: number): Promise<APIResponse> {
    return this.request.get(`/carts/user/${userId}`);
  }
}
