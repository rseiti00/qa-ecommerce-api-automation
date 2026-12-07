export interface LoginResponse {
  accessToken?: string;
  token?: string;
}

export interface CurrentUserResponse {
  id: number;
  username: string;
  email?: string;
  firstName?: string;
  lastName?: string;
}

export interface Product {
  id: number;
  title: string;
  description?: string;
  category?: string;
  price: number;
  stock: number;
}

export interface ProductsResponse {
  products: Product[];
  total?: number;
  skip?: number;
  limit?: number;
}

export interface CartProduct {
  id: number;
  quantity: number;
}

export interface CreateCartPayload {
  userId?: number;
  products: CartProduct[];
}

export interface Cart {
  id?: number;
  userId: number;
  products: CartProduct[];
  total: number;
  discountedTotal?: number;
  totalProducts?: number;
  totalQuantity: number;
}

export interface CartsResponse {
  carts: Cart[];
  total?: number;
  skip?: number;
  limit?: number;
}
