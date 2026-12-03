export type ProductStatus = 'in-stock' | 'out-of-stock' | 'preorder' | 'in-transit';

export type OrderStatus = 'placed' | 'assembling' | 'ready';

export type PageId = 'catalog' | 'cart' | 'orders' | 'adminOrders';

export type FilterType = 'all' | ProductStatus;

export interface Product {
  firebaseKey: string;
  name: string;
  price: number;
  description: string;
  image: string;
  status: ProductStatus;
  quantity: number | null;
  sku: string;
  createdAt?: string;
}

export interface CartItem {
  id: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
}

export interface OrderItem {
  id: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
}

export interface Order {
  firebaseKey?: string;
  orderNumber: string;
  deviceId: string;
  items: OrderItem[];
  total: number;
  totalItems?: number;
  status: OrderStatus | 'processing';
  createdAt: string;
  readyAt?: string | null;
  deducted?: boolean;
}

export interface StockUnavailableItem extends CartItem {
  reason: string;
}

export interface StockAvailableItem extends CartItem {
  originalQuantity?: number;
}

export interface NotificationItem {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info' | 'warning';
}

export const QUICK_SEARCH_TERMS = [
  'СВЕКЛА', 'Огурцы', 'Томат', 'Арбуз', 'Дыня', 'Тыква', 'Фасоль', 'Горох',
  'Перец', 'Кукуруза', 'Пак чой', 'Салат', 'Редис', 'Баклажаны',
  'Кабачки', 'Морковь', 'Вигна', 'Пекинская капуста', 'Капуста',
  'Сельдерей', 'Укроп',
];

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  placed: 'Оформлен',
  assembling: 'В сборке',
  ready: 'Готов',
};
