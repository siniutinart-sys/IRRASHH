import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, ChevronUp, LogOut, Settings, Store, User } from 'lucide-react';
import { AdminProductForm } from './components/AdminProductForm';
import { BottomNav } from './components/BottomNav';
import { CartPage } from './components/CartPage';
import { CatalogPage } from './components/CatalogPage';
import { LoginPanel } from './components/LoginPanel';
import {
  ConfirmModal,
  ImageModal,
  OrderSuccessModal,
  StatusModal,
  StockCheckModal,
  ToastNotifications,
} from './components/Modals';
import { OrdersPage } from './components/OrdersPage';
import { SplashScreen } from './components/SplashScreen';
import {
  advancedSearch,
  collectSkus,
  generateSku,
  getDatabase,
  loadProductsCache,
  normalizeOrder,
  normalizeProduct,
  saveProductsCache,
  type FirebaseSnapshot,
} from './services/firebase';
import type {
  CartItem,
  FilterType,
  NotificationItem,
  Order,
  OrderStatus,
  PageId,
  Product,
  ProductStatus,
  StockAvailableItem,
  StockUnavailableItem,
} from './types';

const ADMIN_CREDENTIALS = { username: 'admin', password: '9561' };

function getOrCreateDeviceId(): string {
  const existing = localStorage.getItem('deviceId');
  if (existing) return existing;
  const created = 'device_' + Date.now() + '_' + Math.random().toString(36).slice(2, 11);
  localStorage.setItem('deviceId', created);
  return created;
}

function snapshotToOrders(snapshot: FirebaseSnapshot): Order[] {
  const val = snapshot.val();
  if (!val || typeof val !== 'object') return [];
  return Object.entries(val)
    .map(([key, raw]) => normalizeOrder(key, raw as Record<string, unknown>))
    .reverse();
}

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(
    () => localStorage.getItem('isLoggedIn') === 'true',
  );
  const [isAdmin, setIsAdmin] = useState<boolean>(
    () => localStorage.getItem('isAdmin') === 'true',
  );
  const [deviceId] = useState<string>(() => getOrCreateDeviceId());

  const [products, setProducts] = useState<Product[]>(() => loadProductsCache() || []);
  const [productsLoaded, setProductsLoaded] = useState<boolean>(
    () => (loadProductsCache()?.length || 0) > 0,
  );
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem('cart') || '[]');
      return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [deductedOrders, setDeductedOrders] = useState<Record<string, boolean>>(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem('deductedOrders') || '{}');
      return parsed && typeof parsed === 'object'
        ? (parsed as Record<string, boolean>)
        : {};
    } catch {
      return {};
    }
  });

  const [allOrders, setAllOrders] = useState<Order[]>([]);

  const [currentPage, setCurrentPage] = useState<PageId>('catalog');
  const [currentFilter, setCurrentFilter] = useState<FilterType>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const [adminPanelOpen, setAdminPanelOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [statusModalProductId, setStatusModalProductId] = useState<string | null>(null);

  const [stockCheckOpen, setStockCheckOpen] = useState(false);
  const [stockCheckLoading, setStockCheckLoading] = useState(false);
  const [availableItems, setAvailableItems] = useState<StockAvailableItem[]>([]);
  const [unavailableItems, setUnavailableItems] = useState<StockUnavailableItem[]>([]);
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);
  const [successOrderNumber, setSuccessOrderNumber] = useState<string | null>(null);
  const [fullscreenImage, setFullscreenImage] = useState<{ url: string; alt: string } | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const showNotification = useCallback(
    (message: string, type: NotificationItem['type'] = 'info') => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setNotifications((prev) => [...prev, { id, message, type }]);
      window.setTimeout(() => {
        setNotifications((prev) => prev.filter((item) => item.id !== id));
      }, 3000);
    },
    [],
  );

  useEffect(() => {
    try {
      localStorage.setItem('cart', JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    const db = getDatabase();
    if (!db) {
      setProductsLoaded(true);
      return;
    }

    const productsRef = db.ref('products');
    productsRef.on(
      'value',
      (snapshot) => {
        const data = snapshot.val();
        const nextProducts: Product[] = data
          ? Object.entries(data).map(([key, raw]) =>
              normalizeProduct(key, raw as Record<string, unknown>),
            )
          : [];
        setProducts(nextProducts);
        setProductsLoaded(true);
        saveProductsCache(nextProducts);
      },
      () => {
        setProductsLoaded(true);
      },
    );

    return () => {
      productsRef.off('value');
    };
  }, []);

  useEffect(() => {
    if (!isLoggedIn) return;
    const db = getDatabase();
    if (!db) return;

    const ordersRef = db.ref('orders');
    ordersRef.on(
      'value',
      (snapshot) => {
        setAllOrders(snapshotToOrders(snapshot));
      },
      () => {
        // Ignore transient read error; manual refresh can retry
      },
    );

    return () => {
      ordersRef.off('value');
    };
  }, [isLoggedIn]);

  const refreshOrders = useCallback(() => {
    const db = getDatabase();
    if (!db) return;
    db.ref('orders')
      .once('value', (snapshot) => {
        setAllOrders(snapshotToOrders(snapshot));
      })
      .catch(() => {
        // Ignore if listener handles updates
      });
  }, []);

  const userOrders = useMemo(
    () => allOrders.filter((o) => o.deviceId === deviceId),
    [allOrders, deviceId],
  );

  const adminOrders = useMemo(() => allOrders, [allOrders]);

  useEffect(() => {
    const updateVisibility = () => {
      const scrollY = window.scrollY || document.documentElement.scrollTop;
      const docHeight = document.documentElement.scrollHeight;
      const winHeight = window.innerHeight;
      const nearBottom = scrollY + winHeight >= docHeight - 200;

      setShowScrollTop(scrollY > 250);
      setShowScrollBottom(!nearBottom && docHeight > winHeight + 200);
    };

    updateVisibility();
    window.addEventListener('scroll', updateVisibility, { passive: true });
    window.addEventListener('resize', updateVisibility);
    return () => {
      window.removeEventListener('scroll', updateVisibility);
      window.removeEventListener('resize', updateVisibility);
    };
  }, [currentPage, products, userOrders, adminOrders]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setStatusModalProductId(null);
        setStockCheckOpen(false);
        setFullscreenImage(null);
        setSuccessOrderNumber(null);
        setConfirmDialog(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filteredProducts = useMemo(() => {
    let list = [...products];
    if (currentFilter !== 'all') {
      list = list.filter((p) => p.status === currentFilter);
    }
    if (searchTerm.trim()) {
      list = advancedSearch(searchTerm, list).results;
    }
    return list;
  }, [products, currentFilter, searchTerm]);

  const totalCartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  const handleSelectPage = (page: PageId) => {
    if (page === 'adminOrders' && !isAdmin) {
      setCurrentPage('catalog');
      return;
    }
    setCurrentPage(page);
    if (page === 'orders' || page === 'adminOrders') {
      refreshOrders();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLoginVisitor = () => {
    setIsLoggedIn(true);
    setIsAdmin(false);
    localStorage.setItem('isLoggedIn', 'true');
    localStorage.setItem('isAdmin', 'false');
    setCurrentPage('catalog');
    showNotification('Добро пожаловать!', 'success');
  };

  const handleLoginAdmin = (username: string, password: string): boolean => {
    if (username === ADMIN_CREDENTIALS.username && password === ADMIN_CREDENTIALS.password) {
      setIsLoggedIn(true);
      setIsAdmin(true);
      localStorage.setItem('isLoggedIn', 'true');
      localStorage.setItem('isAdmin', 'true');
      setCurrentPage('catalog');
      showNotification('Вход выполнен (администратор)', 'success');
      return true;
    }
    showNotification('Неверный логин или пароль', 'error');
    return false;
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setIsAdmin(false);
    setAdminPanelOpen(false);
    setEditingProduct(null);
    setCurrentPage('catalog');
    localStorage.setItem('isLoggedIn', 'false');
    localStorage.setItem('isAdmin', 'false');
    showNotification('Вы вышли из системы', 'info');
  };

  const handleSearchSubmit = (term: string) => {
    if (!term.trim()) {
      showNotification('Введите поисковый запрос', 'error');
      return;
    }
    setSearchTerm(term);
    let base = [...products];
    if (currentFilter !== 'all') {
      base = base.filter((p) => p.status === currentFilter);
    }
    const res = advancedSearch(term, base);
    if (res.notFound) {
      showNotification(`Товар с артикулом ${term} не найден`, 'error');
    } else {
      showNotification(`Поиск: "${term}"`, 'success');
    }
  };

  const handleClearSearch = () => {
    setSearchTerm('');
    showNotification('Поиск очищен', 'success');
  };

  const handleCopyText = (text: string, msg: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => showNotification(msg, 'success'))
        .catch(() => showNotification('Ошибка копирования', 'error'));
    } else {
      const input = document.createElement('input');
      input.value = text;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      showNotification(msg, 'success');
    }
  };

  const handleAddToCart = (productId: string) => {
    const product = products.find((p) => p.firebaseKey === productId);
    if (!product) return;

    if (product.status !== 'in-stock') {
      showNotification('Товар недоступен для заказа', 'error');
      return;
    }
    if (product.quantity != null && product.quantity <= 0) {
      showNotification('Товар закончился', 'error');
      return;
    }

    const existing = cart.find((item) => item.id === productId);
    if (existing) {
      if (product.quantity != null && existing.quantity >= product.quantity) {
        showNotification(`Максимум ${product.quantity} шт`, 'error');
        return;
      }
      setCart((prev) =>
        prev.map((i) =>
          i.id === productId
            ? {
                ...i,
                name: product.name,
                price: product.price,
                image: product.image,
                quantity: i.quantity + 1,
              }
            : i,
        ),
      );
    } else {
      setCart((prev) => [
        ...prev,
        {
          id: productId,
          name: product.name,
          price: product.price,
          image: product.image,
          quantity: 1,
        },
      ]);
    }
    showNotification('Товар добавлен в корзину', 'success');
  };

  const handleUpdateQuantity = (productId: string, change: number) => {
    const item = cart.find((i) => i.id === productId);
    if (!item) return;
    const product = products.find((p) => p.firebaseKey === productId);
    const newQty = item.quantity + change;

    if (product && product.quantity != null && newQty > product.quantity) {
      showNotification(`Максимум ${product.quantity} шт`, 'error');
      return;
    }

    if (newQty <= 0) {
      setCart((prev) => prev.filter((i) => i.id !== productId));
      showNotification('Товар удален', 'success');
    } else {
      setCart((prev) =>
        prev.map((i) => (i.id === productId ? { ...i, quantity: newQty } : i)),
      );
    }
  };

  const handleRemoveFromCart = (productId: string) => {
    setCart((prev) => prev.filter((i) => i.id !== productId));
    showNotification('Товар удален', 'success');
  };

  const handleOpenStockCheck = () => {
    if (cart.length === 0) {
      showNotification('Корзина пуста', 'error');
      return;
    }
    setStockCheckOpen(true);
    setStockCheckLoading(true);

    window.setTimeout(() => {
      const nextUnavailable: StockUnavailableItem[] = [];
      const nextAvailable: StockAvailableItem[] = [];

      cart.forEach((item) => {
        const product = products.find((p) => p.firebaseKey === item.id);
        if (!product) {
          nextUnavailable.push({ ...item, reason: 'Товар больше не продается' });
          return;
        }
        if (product.status !== 'in-stock') {
          nextUnavailable.push({
            ...item,
            reason:
              product.status === 'out-of-stock'
                ? 'Нет в наличии'
                : product.status === 'preorder'
                  ? 'Только под заказ'
                  : 'В пути',
          });
          return;
        }
        if (product.quantity != null) {
          if (product.quantity <= 0) {
            nextUnavailable.push({ ...item, reason: 'Закончился на складе' });
          } else if (product.quantity < item.quantity) {
            nextAvailable.push({
              ...item,
              price: product.price,
              name: product.name,
              image: product.image,
              quantity: product.quantity,
              originalQuantity: item.quantity,
            });
            nextUnavailable.push({
              ...item,
              quantity: item.quantity - product.quantity,
              reason: `Доступно только ${product.quantity} шт`,
            });
          } else {
            nextAvailable.push({
              ...item,
              price: product.price,
              name: product.name,
              image: product.image,
            });
          }
        } else {
          nextAvailable.push({
            ...item,
            price: product.price,
            name: product.name,
            image: product.image,
          });
        }
      });

      setAvailableItems(nextAvailable);
      setUnavailableItems(nextUnavailable);
      setStockCheckLoading(false);
    }, 320);
  };

  const handleCreateOrder = () => {
    const db = getDatabase();
    if (!db || isCreatingOrder) return;
    if (availableItems.length === 0) {
      showNotification('Нет доступных товаров', 'error');
      return;
    }

    setIsCreatingOrder(true);
    setStockCheckOpen(false);

    const orderNumber = Math.floor(100000 + Math.random() * 900000).toString();
    const totalItems = availableItems.reduce((sum, i) => sum + i.quantity, 0);

    const orderData: Omit<Order, 'firebaseKey'> = {
      orderNumber,
      deviceId,
      items: availableItems.map((i) => ({
        id: i.id,
        name: i.name,
        price: i.price,
        image: i.image,
        quantity: i.quantity,
      })),
      total: availableItems.reduce((sum, i) => sum + i.price * i.quantity, 0),
      totalItems,
      status: 'placed',
      createdAt: new Date().toLocaleString('ru-RU'),
      readyAt: null,
      deducted: false,
    };

    db.ref('orders')
      .push(orderData)
      .then(() => {
        const orderedIds = availableItems.map((i) => i.id);
        setCart((prev) => prev.filter((item) => !orderedIds.includes(item.id)));
        setSuccessOrderNumber(orderNumber);
        setIsCreatingOrder(false);
        refreshOrders();
      })
      .catch(() => {
        showNotification('Ошибка создания заказа', 'error');
        setIsCreatingOrder(false);
      });
  };

  const handleProductFormSubmit = (data: {
    name: string;
    price: number;
    description: string;
    image: string;
    status: ProductStatus;
    quantity: number | null;
  }) => {
    const db = getDatabase();
    if (!db || !isAdmin) {
      showNotification('Доступно только администратору', 'error');
      return;
    }

    if (editingProduct) {
      const payload = {
        ...data,
        createdAt: editingProduct.createdAt || new Date().toLocaleDateString('ru-RU'),
      };
      db.ref('products/' + editingProduct.firebaseKey)
        .update(payload)
        .then(() => {
          showNotification('Товар обновлен', 'success');
          setEditingProduct(null);
          setAdminPanelOpen(false);
        })
        .catch(() => showNotification('Ошибка обновления', 'error'));
    } else {
      const sku = generateSku(collectSkus(products));
      const payload = {
        ...data,
        sku,
        createdAt: new Date().toLocaleDateString('ru-RU'),
      };
      db.ref('products')
        .push(payload)
        .then(() => {
          showNotification('Товар добавлен', 'success');
        })
        .catch(() => showNotification('Ошибка добавления', 'error'));
    }
  };

  const handleDeleteProduct = (productId: string) => {
    if (!isAdmin) return;
    setConfirmDialog({
      title: 'Удалить товар?',
      message: 'Вы уверены, что хотите удалить этот товар из каталога?',
      onConfirm: () => {
        const db = getDatabase();
        if (!db) return;
        db.ref('products/' + productId)
          .remove()
          .then(() => showNotification('Товар удален', 'success'))
          .catch(() => showNotification('Ошибка удаления', 'error'));
      },
    });
  };

  const handleChangeProductStatus = (newStatus: ProductStatus) => {
    if (!statusModalProductId) return;
    const db = getDatabase();
    if (!db) return;
    db.ref('products/' + statusModalProductId)
      .update({ status: newStatus })
      .then(() => showNotification('Статус изменен', 'success'))
      .catch(() => showNotification('Ошибка изменения статуса', 'error'));
    setStatusModalProductId(null);
  };

  const resolveOrderKey = async (order: Order): Promise<string | null> => {
    if (order.firebaseKey) return order.firebaseKey;
    const db = getDatabase();
    if (!db) return null;
    const snap = await db.ref('orders').once('value');
    const val = snap.val();
    if (!val || typeof val !== 'object') return null;
    const found = Object.entries(val).find(
      ([, raw]) => (raw as Record<string, unknown>)?.orderNumber === order.orderNumber,
    );
    return found ? found[0] : null;
  };

  const updateOrderStatus = async (
    order: Order,
    newStatus: OrderStatus,
    msg: string,
  ) => {
    const db = getDatabase();
    if (!db) return;
    try {
      const key = await resolveOrderKey(order);
      if (!key) {
        showNotification('Заказ не найден', 'error');
        return;
      }
      const update: Record<string, unknown> = { status: newStatus };
      if (newStatus === 'ready') {
        update.readyAt = new Date().toLocaleString('ru-RU');
      }
      await db.ref('orders/' + key).update(update);
      showNotification(msg, 'success');
      refreshOrders();
    } catch {
      showNotification('Ошибка обновления статуса', 'error');
    }
  };

  const handleDeductOrder = async (order: Order) => {
    if (deductedOrders[order.orderNumber] || order.deducted) {
      showNotification('Товары уже списаны', 'error');
      return;
    }
    const db = getDatabase();
    if (!db) return;

    try {
      const key = await resolveOrderKey(order);
      if (!key) {
        showNotification('Заказ не найден', 'error');
        return;
      }

      const items = Array.isArray(order.items) ? order.items : [];
      const productUpdates: Array<Promise<void>> = [];

      items.forEach((item) => {
        const product = products.find((p) => p.firebaseKey === item.id);
        if (product && product.quantity != null) {
          const newQty = Math.max(0, product.quantity - item.quantity);
          const update: Record<string, unknown> = { quantity: newQty };
          if (newQty === 0) update.status = 'out-of-stock';
          productUpdates.push(db.ref('products/' + item.id).update(update));
        }
      });

      await Promise.all(productUpdates);
      await db.ref('orders/' + key).update({ deducted: true });

      const nextDeducted = { ...deductedOrders, [order.orderNumber]: true };
      setDeductedOrders(nextDeducted);
      localStorage.setItem('deductedOrders', JSON.stringify(nextDeducted));

      showNotification('Товары списаны со склада', 'success');
      refreshOrders();
    } catch {
      showNotification('Ошибка списания товаров', 'error');
    }
  };

  const handleDeleteOrder = (order: Order) => {
    setConfirmDialog({
      title: 'Удалить заказ?',
      message: 'Удалить этот заказ? Товары со склада списаны НЕ будут.',
      onConfirm: async () => {
        const db = getDatabase();
        if (!db) return;
        try {
          const key = await resolveOrderKey(order);
          if (!key) {
            showNotification('Заказ не найден', 'error');
            return;
          }
          await db.ref('orders/' + key).remove();

          const nextDeducted = { ...deductedOrders };
          delete nextDeducted[order.orderNumber];
          setDeductedOrders(nextDeducted);
          localStorage.setItem('deductedOrders', JSON.stringify(nextDeducted));

          showNotification('Заказ удален', 'success');
          refreshOrders();
        } catch {
          showNotification('Ошибка удаления заказа', 'error');
        }
      },
    });
  };

  return (
    <>
      <SplashScreen ready={productsLoaded} />

      {!isLoggedIn ? (
        <LoginPanel
          onLoginVisitor={handleLoginVisitor}
          onLoginAdmin={handleLoginAdmin}
        />
      ) : (
        <div id="mainApp">
          <div className="max-w-[1200px] mx-auto px-3 sm:px-6 pt-3 sm:pt-5">
            {/* iOS 26 Liquid Glass Header */}
            <header className="ios-glass-bar rounded-[24px] px-4 sm:px-6 py-3 mb-5">
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => handleSelectPage('catalog')}
                  className="flex items-center gap-2.5 cursor-pointer text-left shrink-0"
                >
                  <div className="w-9 h-9 rounded-[12px] bg-gradient-to-br from-[#0051d5] via-[#007aff] to-[#5ac8fa] text-white flex items-center justify-center shadow-[0_6px_16px_rgba(0,122,255,0.28)]">
                    <Store className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <span className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 whitespace-nowrap tracking-tight">
                    Восточный Базар
                  </span>
                </button>

                <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
                  <span className="hidden sm:inline-flex items-center gap-1.5 text-sm text-slate-500 font-medium whitespace-nowrap">
                    <User className="w-4 h-4 text-[#007aff]" aria-hidden="true" />
                    <strong id="displayUserName" className="text-slate-900 font-semibold">
                      {isAdmin ? 'Администратор' : 'Гость'}
                    </strong>
                  </span>

                  {isAdmin && (
                    <button
                      type="button"
                      id="adminPanelToggle"
                      onClick={() => setAdminPanelOpen((prev) => !prev)}
                      className={`min-h-[38px] py-2 px-3.5 rounded-full font-semibold text-xs transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border ${
                        adminPanelOpen
                          ? 'bg-[#007aff] border-[#007aff] text-white shadow-[0_6px_14px_rgba(0,122,255,0.28)]'
                          : 'bg-white/80 border-white text-slate-700 hover:text-[#007aff] hover:border-[#007aff]/30'
                      }`}
                    >
                      <Settings className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Управление</span>
                    </button>
                  )}

                  <button
                    type="button"
                    id="logoutBtn"
                    onClick={handleLogout}
                    className="min-h-[38px] py-2 px-3.5 rounded-full font-semibold text-xs bg-[#fff1f0] hover:bg-[#ff3b30] text-[#ff3b30] hover:text-white border border-[#ff3b30]/15 transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Выйти</span>
                  </button>
                </div>
              </div>
            </header>

            {isAdmin && (
              <AdminProductForm
                visible={adminPanelOpen}
                editingProduct={editingProduct}
                onSubmit={handleProductFormSubmit}
                onCancelEdit={() => {
                  setEditingProduct(null);
                  setAdminPanelOpen(false);
                }}
              />
            )}

            <AnimatePresence mode="wait">
              {currentPage === 'catalog' && (
                <motion.div
                  key="page-catalog"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                >
                  <CatalogPage
                    products={filteredProducts}
                    totalProductCount={products.length}
                    loading={!productsLoaded}
                    isAdmin={isAdmin}
                    cart={cart}
                    searchTerm={searchTerm}
                    currentFilter={currentFilter}
                    onSearchChange={setSearchTerm}
                    onSearchSubmit={handleSearchSubmit}
                    onClearSearch={handleClearSearch}
                    onFilterChange={setCurrentFilter}
                    onAddToCart={handleAddToCart}
                    onUpdateCartQuantity={handleUpdateQuantity}
                    onEditProduct={(id) => {
                      const found = products.find((p) => p.firebaseKey === id) || null;
                      setEditingProduct(found);
                      setAdminPanelOpen(true);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    onDeleteProduct={handleDeleteProduct}
                    onOpenStatusModal={(id) => {
                      if (!isAdmin) {
                        showNotification('Доступно только администратору', 'error');
                        return;
                      }
                      setStatusModalProductId(id);
                    }}
                    onOpenImage={(url, alt) => setFullscreenImage({ url, alt })}
                    onCopySku={(sku) => handleCopyText(sku, 'Артикул скопирован')}
                  />
                </motion.div>
              )}

              {currentPage === 'cart' && (
                <motion.div
                  key="page-cart"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                >
                  <CartPage
                    cart={cart}
                    products={products}
                    isCreatingOrder={isCreatingOrder}
                    onUpdateQuantity={handleUpdateQuantity}
                    onRemoveFromCart={handleRemoveFromCart}
                    onOpenStockCheck={handleOpenStockCheck}
                    onOpenImage={(url, alt) => setFullscreenImage({ url, alt })}
                    onShowInfo={(msg) => showNotification(msg, 'info')}
                    onBrowseCatalog={() => handleSelectPage('catalog')}
                  />
                </motion.div>
              )}

              {currentPage === 'orders' && (
                <motion.div
                  key="page-orders"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                >
                  <OrdersPage
                    mode="user"
                    orders={userOrders}
                    deductedOrders={deductedOrders}
                    onOpenImage={(url, alt) => setFullscreenImage({ url, alt })}
                  />
                </motion.div>
              )}

              {currentPage === 'adminOrders' && isAdmin && (
                <motion.div
                  key="page-admin-orders"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                >
                  <OrdersPage
                    mode="admin"
                    orders={adminOrders}
                    deductedOrders={deductedOrders}
                    onOpenImage={(url, alt) => setFullscreenImage({ url, alt })}
                    onStartAssembling={(order) =>
                      updateOrderStatus(order, 'assembling', 'Заказ переведен в сборку')
                    }
                    onMarkReady={(order) =>
                      updateOrderStatus(order, 'ready', 'Заказ готов')
                    }
                    onDeductOrder={handleDeductOrder}
                    onDeleteOrder={handleDeleteOrder}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* iOS 26 Liquid Glass Bottom Navigation Bar */}
      <BottomNav
        visible={isLoggedIn}
        currentPage={currentPage}
        cartCount={totalCartCount}
        isAdmin={isAdmin}
        onSelectPage={handleSelectPage}
      />

      {/* Scroll Buttons */}
      {isLoggedIn && (
        <div
          id="scrollButtons"
          className="fixed right-3 sm:right-5 bottom-[96px] sm:bottom-[104px] flex flex-col gap-2 z-[950]"
        >
          <button
            type="button"
            id="scrollTopBtn"
            title="Наверх"
            aria-label="Наверх"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className={`w-11 h-11 rounded-full ios-glass-bar text-[#007aff] flex items-center justify-center transition-all duration-300 cursor-pointer ${
              showScrollTop
                ? 'opacity-100 visible translate-y-0 scale-100 hover:-translate-y-0.5 hover:bg-white'
                : 'opacity-0 invisible translate-y-4 scale-75 pointer-events-none'
            }`}
          >
            <ChevronUp className="w-5 h-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            id="scrollBottomBtn"
            title="Вниз"
            aria-label="Вниз"
            onClick={() =>
              window.scrollTo({
                top: document.documentElement.scrollHeight,
                behavior: 'smooth',
              })
            }
            className={`w-11 h-11 rounded-full ios-glass-bar text-[#007aff] flex items-center justify-center transition-all duration-300 cursor-pointer ${
              showScrollBottom
                ? 'opacity-100 visible translate-y-0 scale-100 hover:-translate-y-0.5 hover:bg-white'
                : 'opacity-0 invisible translate-y-4 scale-75 pointer-events-none'
            }`}
          >
            <ChevronDown className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Modals */}
      <StatusModal
        open={Boolean(statusModalProductId)}
        onClose={() => setStatusModalProductId(null)}
        onSelectStatus={handleChangeProductStatus}
      />

      <StockCheckModal
        open={stockCheckOpen}
        loading={stockCheckLoading}
        availableItems={availableItems}
        unavailableItems={unavailableItems}
        onClose={() => setStockCheckOpen(false)}
        onConfirmOrder={handleCreateOrder}
        onOpenImage={(url, alt) => setFullscreenImage({ url, alt })}
      />

      <ImageModal
        image={fullscreenImage}
        onClose={() => setFullscreenImage(null)}
      />

      <OrderSuccessModal
        orderNumber={successOrderNumber}
        onClose={() => setSuccessOrderNumber(null)}
        onCopyOrderNumber={(num) => handleCopyText(num, 'Номер заказа скопирован')}
      />

      <ConfirmModal
        dialog={confirmDialog}
        onClose={() => setConfirmDialog(null)}
      />

      {isCreatingOrder && (
        <div
          id="loadingOverlay"
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-md flex items-center justify-center z-[4000] flex-col text-white"
        >
          <div className="w-14 h-14 border-4 border-white/25 border-t-[#5ac8fa] rounded-full animate-spin mb-4" />
          <div className="text-lg font-semibold">Создание заказа...</div>
        </div>
      )}

      <ToastNotifications items={notifications} />
    </>
  );
}
