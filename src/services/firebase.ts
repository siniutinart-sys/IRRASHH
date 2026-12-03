import type { Order, OrderItem, OrderStatus, Product, ProductStatus } from '../types';

const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyD5raYGkouHML1q2awhg82y9Y6M1GkbMT',
  authDomain: 'vostochnyi-bazar.firebaseapp.com',
  databaseURL: 'https://vostochnyi-bazar-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'vostochnyi-bazar',
  storageBucket: 'vostochnyi-bazar.firebasestorage.app',
  messagingSenderId: '746249741207',
  appId: '1:746249741207:web:608aaoa8947864bf8a5ed2',
};

export const CACHE_KEY_PRODUCTS = 'vb_products_cache_v5';

export interface FirebaseSnapshot {
  val: () => Record<string, unknown> | null;
  forEach: (cb: (child: { key: string; val: () => Order }) => void) => void;
}

export interface FirebaseDatabaseRef {
  on: (
    event: string,
    callback: (snapshot: FirebaseSnapshot) => void,
    errorCallback?: (error: unknown) => void,
  ) => void;
  off: (event?: string) => void;
  once: (
    event: string,
    callback?: (snapshot: FirebaseSnapshot) => void,
  ) => Promise<FirebaseSnapshot>;
  push: (value: unknown) => Promise<unknown>;
  update: (value: Record<string, unknown>) => Promise<void>;
  remove: () => Promise<void>;
  orderByChild: (child: string) => {
    equalTo: (value: string) => {
      once: (
        event: string,
        callback?: (snapshot: FirebaseSnapshot) => void,
      ) => Promise<FirebaseSnapshot>;
    };
  };
}

interface FirebaseGlobal {
  apps: unknown[];
  initializeApp: (config: typeof FIREBASE_CONFIG) => void;
  database: () => {
    ref: (path: string) => FirebaseDatabaseRef;
  };
}

declare global {
  interface Window {
    firebase?: FirebaseGlobal;
  }
}

export function getDatabase() {
  const fb = window.firebase;
  if (!fb) return null;
  if (!fb.apps || fb.apps.length === 0) {
    fb.initializeApp(FIREBASE_CONFIG);
  }
  return fb.database();
}

const VALID_PRODUCT_STATUSES = new Set<ProductStatus>([
  'in-stock',
  'out-of-stock',
  'preorder',
  'in-transit',
]);

export function normalizeProduct(
  firebaseKey: string,
  raw: Record<string, unknown> | null | undefined,
): Product {
  const data = raw || {};
  const rawQty = data.quantity;
  const parsedQty =
    rawQty === undefined || rawQty === null || rawQty === ''
      ? null
      : Number.isFinite(Number(rawQty))
        ? Number(rawQty)
        : null;

  const rawStatus = String(data.status || 'in-stock') as ProductStatus;
  const status: ProductStatus = VALID_PRODUCT_STATUSES.has(rawStatus)
    ? rawStatus
    : 'in-stock';

  return {
    firebaseKey,
    name: String(data.name || 'Без названия'),
    price: Number(data.price) || 0,
    description: String(data.description || ''),
    image: String(data.image || ''),
    status,
    quantity: parsedQty,
    sku: String(data.sku || ''),
    createdAt: data.createdAt ? String(data.createdAt) : undefined,
  };
}

export function normalizeOrder(
  firebaseKey: string,
  raw: Record<string, unknown> | null | undefined,
): Order {
  const data = raw || {};
  const rawItems = data.items;
  const itemList: OrderItem[] = Array.isArray(rawItems)
    ? (rawItems as OrderItem[])
    : rawItems && typeof rawItems === 'object'
      ? (Object.values(rawItems) as OrderItem[])
      : [];

  return {
    firebaseKey,
    orderNumber: String(data.orderNumber || ''),
    deviceId: String(data.deviceId || ''),
    items: itemList.map((i) => ({
      id: String(i?.id || ''),
      name: String(i?.name || 'Товар'),
      price: Number(i?.price) || 0,
      image: String(i?.image || ''),
      quantity: Number(i?.quantity) || 1,
    })),
    total: Number(data.total) || 0,
    totalItems: data.totalItems !== undefined ? Number(data.totalItems) : undefined,
    status: (data.status as OrderStatus | 'processing') || 'placed',
    createdAt: String(data.createdAt || ''),
    readyAt: data.readyAt ? String(data.readyAt) : null,
    deducted: Boolean(data.deducted),
  };
}

export function formatPrice(price: number): string {
  return Number(price || 0).toLocaleString('ru-RU');
}

export function generateSku(existingSkus: Set<string>): string {
  let sku = '';
  do {
    sku = Math.floor(100000000 + Math.random() * 900000000).toString();
  } while (existingSkus.has(sku));
  return sku;
}

export function collectSkus(products: Product[]): Set<string> {
  const skus = new Set<string>();
  products.forEach((p) => {
    if (p.sku) skus.add(p.sku);
  });
  return skus;
}

export function saveProductsCache(products: Product[]): void {
  try {
    localStorage.setItem(
      CACHE_KEY_PRODUCTS,
      JSON.stringify({
        ts: Date.now(),
        data: products,
      }),
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function loadProductsCache(): Product[] | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY_PRODUCTS);
    if (!raw) return null;
    const cache = JSON.parse(raw) as { data?: Array<Record<string, unknown>> };
    if (!cache || !Array.isArray(cache.data)) return null;
    return cache.data.map((item, idx) =>
      normalizeProduct(String(item.firebaseKey || `cached_${idx}`), item),
    );
  } catch {
    return null;
  }
}

export function getOrderStatus(order: Order): OrderStatus {
  if (order.status === 'processing' || order.status === 'placed') return 'placed';
  if (order.status === 'assembling') return 'assembling';
  if (order.status === 'ready') return 'ready';
  return 'placed';
}

export function advancedSearch(
  term: string,
  products: Product[],
): { results: Product[]; notFound: boolean } {
  if (!term.trim()) return { results: products, notFound: false };

  const searchTerm = term.toLowerCase().trim();
  const isSkuSearch = /^\d{9}$/.test(searchTerm);

  const exactMatches: Array<{ product: Product; score: number }> = [];
  const similarMatches: Array<{ product: Product; score: number }> = [];

  products.forEach((product) => {
    let score = 0;
    let exactMatch = false;

    if (product.sku && product.sku === searchTerm) {
      score += 2000;
      exactMatch = true;
    }

    const name = (product.name || '').toLowerCase();
    if (name === searchTerm) {
      score += 1000;
      exactMatch = true;
    } else if (name.includes(searchTerm)) {
      score += 500;
    }

    const desc = (product.description || '').toLowerCase();
    if (desc.includes(searchTerm)) {
      score += 200;
    }

    if (score > 0) {
      if (exactMatch) exactMatches.push({ product, score });
      else similarMatches.push({ product, score });
    }
  });

  exactMatches.sort((a, b) => b.score - a.score);
  similarMatches.sort((a, b) => b.score - a.score);

  const results = [
    ...exactMatches.map((r) => r.product),
    ...similarMatches.map((r) => r.product),
  ];

  return { results, notFound: isSkuSearch && results.length === 0 };
}
