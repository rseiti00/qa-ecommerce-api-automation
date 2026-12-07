import { hashPassword } from './security';
import type {
  Coupon,
  IdempotencyRecord,
  Order,
  Product,
  UserRecord,
} from './types';

export interface DataStore {
  users: Map<number, UserRecord>;
  usersByUsername: Map<string, number>;
  tokens: Map<string, number>;
  products: Map<number, Product>;
  carts: Map<number, Map<number, number>>;
  coupons: Map<string, Coupon>;
  orders: Map<number, Order>;
  idempotency: Map<string, IdempotencyRecord>;
  nextUserId: number;
  nextOrderId: number;
}

const SEED_PASSWORD = 'qa123456';

const SEED_USERS = [
  {
    id: 1,
    username: 'qa',
    name: 'QA User',
    passwordHash: hashPassword(SEED_PASSWORD),
  },
  {
    id: 2,
    username: 'qa2',
    name: 'QA User 2',
    passwordHash: hashPassword(SEED_PASSWORD),
  },
] as const;

const SEED_PRODUCTS: Product[] = [
  {
    id: 1,
    title: 'Teclado Mecânico',
    description: 'Teclado ABNT2 com switches marrons e iluminação branca',
    category: 'perifericos',
    priceInCents: 19900,
    stock: 10,
  },
  {
    id: 2,
    title: 'Mouse Sem Fio',
    description: 'Mouse ergonômico com conexão 2.4 GHz e bateria recarregável',
    category: 'perifericos',
    priceInCents: 8900,
    stock: 5,
  },
  {
    id: 3,
    title: 'Hub USB-C',
    description: 'Hub com HDMI, USB 3.0 e leitor de cartões',
    category: 'acessorios',
    priceInCents: 14900,
    stock: 0,
  },
  {
    id: 4,
    title: 'Monitor 27 polegadas',
    description: 'Monitor QHD de 144 Hz com suporte ajustável',
    category: 'monitores',
    priceInCents: 129900,
    stock: 3,
  },
];

const SEED_COUPONS: Coupon[] = [
  {
    code: 'WELCOME10',
    percentOff: 10,
    minimumSubtotalInCents: 0,
  },
  {
    code: 'SAVE20',
    percentOff: 20,
    minimumSubtotalInCents: 50000,
  },
];

export function createStore(): DataStore {
  const createdAt = new Date().toISOString();
  const users = new Map<number, UserRecord>();
  const usersByUsername = new Map<string, number>();

  for (const seedUser of SEED_USERS) {
    users.set(seedUser.id, {
      ...seedUser,
      createdAt,
    });
    usersByUsername.set(seedUser.username, seedUser.id);
  }

  const products = new Map<number, Product>();
  for (const product of SEED_PRODUCTS) {
    products.set(product.id, { ...product });
  }

  const coupons = new Map<string, Coupon>();
  for (const coupon of SEED_COUPONS) {
    coupons.set(coupon.code, { ...coupon });
  }

  return {
    users,
    usersByUsername,
    tokens: new Map(),
    products,
    carts: new Map(),
    coupons,
    orders: new Map(),
    idempotency: new Map(),
    nextUserId: 3,
    nextOrderId: 1,
  };
}

let currentStore = createStore();

export function getStore(): DataStore {
  return currentStore;
}

export function resetStore(): DataStore {
  currentStore = createStore();
  return currentStore;
}
