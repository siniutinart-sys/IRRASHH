import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Gift,
  ImageOff,
  Info,
  Minus,
  Plus,
  ShoppingBag,
  ShoppingCart,
  Tag,
  Ticket,
  Trash2,
} from 'lucide-react';
import { formatPrice } from '../services/firebase';
import type { CartItem, Product } from '../types';

interface CartPageProps {
  cart: CartItem[];
  products: Product[];
  isCreatingOrder: boolean;
  onUpdateQuantity: (productId: string, change: number) => void;
  onRemoveFromCart: (productId: string) => void;
  onOpenStockCheck: () => void;
  onOpenImage: (url: string, alt: string) => void;
  onShowInfo: (msg: string) => void;
  onBrowseCatalog: () => void;
}

const CartThumbnail: React.FC<{
  src: string;
  alt: string;
  onClick: () => void;
}> = ({ src, alt, onClick }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed || !src) {
    return (
      <div className="w-20 h-20 rounded-2xl bg-[#e7f1ff] text-[#007aff]/60 flex items-center justify-center shrink-0">
        <ImageOff className="w-6 h-6" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      onClick={onClick}
      className="w-20 h-20 rounded-2xl object-cover cursor-pointer shrink-0 shadow-sm hover:scale-105 transition-transform"
    />
  );
};

export const CartPage: React.FC<CartPageProps> = ({
  cart,
  products,
  isCreatingOrder,
  onUpdateQuantity,
  onRemoveFromCart,
  onOpenStockCheck,
  onOpenImage,
  onShowInfo,
  onBrowseCatalog,
}) => {
  const [promo, setPromo] = useState('');

  let total = 0;
  let availableCount = 0;
  let hasAvailable = false;

  cart.forEach((item) => {
    const product = products.find((p) => p.firebaseKey === item.id);
    const isAvailable =
      Boolean(product) &&
      product!.status === 'in-stock' &&
      (product!.quantity == null || product!.quantity >= item.quantity);
    if (isAvailable) {
      total += item.price * item.quantity;
      availableCount += item.quantity;
      hasAvailable = true;
    }
  });

  return (
    <div id="cartPage" className="space-y-5">
      <div className="flex items-baseline justify-between flex-wrap gap-2">
        <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 flex items-center gap-3">
          <ShoppingCart className="w-7 h-7 text-[#007aff]" aria-hidden="true" />
          <span>Корзина</span>
        </h2>
        {cart.length > 0 && (
          <span className="text-sm text-slate-600 font-medium tabular-nums">
            Позиций: {cart.length} · К заказу: {availableCount} шт
          </span>
        )}
      </div>

      {cart.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="ios-glass-card rounded-[28px] text-center py-16 px-6 text-slate-500"
        >
          <ShoppingCart className="w-14 h-14 mx-auto mb-4 opacity-35 text-[#007aff]" aria-hidden="true" />
          <h3 className="text-xl font-bold mb-1.5 text-slate-800">Корзина пуста</h3>
          <p className="text-sm mb-6">Добавьте товары из каталога для оформления заказа</p>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={onBrowseCatalog}
            className="min-h-[46px] px-6 py-3 rounded-2xl bg-[#007aff] hover:bg-[#0062cc] text-white font-semibold text-sm inline-flex items-center gap-2 shadow-[0_8px_20px_rgba(0,122,255,0.28)] cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span>Перейти в каталог</span>
          </motion.button>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start">
          {/* Cart Items List */}
          <div id="cartItemsContainer" className="space-y-3">
            <AnimatePresence initial={false}>
              {cart.map((item) => {
                const product = products.find((p) => p.firebaseKey === item.id);
                const isAvailable =
                  Boolean(product) &&
                  product!.status === 'in-stock' &&
                  (product!.quantity == null || product!.quantity >= item.quantity);
                const itemTotal = item.price * item.quantity;
                const maxQty =
                  product && product.quantity != null ? ` / ${product.quantity} шт` : '';

                const unavailableReason = !product
                  ? 'Товар удалён'
                  : product.status !== 'in-stock'
                    ? product.status === 'out-of-stock'
                      ? 'Нет в наличии'
                      : product.status === 'preorder'
                        ? 'Только под заказ'
                        : 'В пути'
                    : product.quantity != null && product.quantity < item.quantity
                      ? `Доступно ${product.quantity} шт`
                      : null;

                return (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -24, scale: 0.96 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className={`ios-glass-card flex flex-wrap sm:flex-nowrap items-center gap-4 p-4 rounded-[22px] transition-colors ${
                      !isAvailable ? '!bg-[#fff5f5]/90 !border-[#fecaca]' : ''
                    }`}
                  >
                    <CartThumbnail
                      src={item.image}
                      alt={item.name}
                      onClick={() => onOpenImage(item.image, item.name)}
                    />

                    <div className="flex-1 min-w-[200px]">
                      <div className="font-bold text-slate-900 mb-1 flex flex-wrap items-center gap-2">
                        <span>{item.name}</span>
                        {!isAvailable && unavailableReason && (
                          <span className="text-[#ff3b30] text-xs font-bold">
                            · {unavailableReason}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-3 items-center justify-between">
                        <div className="flex items-center gap-3 text-sm">
                          <span className="text-slate-500 inline-flex items-center gap-1 tabular-nums">
                            <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                            {formatPrice(item.price)} ₽/шт
                          </span>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <span className="text-[#007aff] font-bold tabular-nums">
                            {formatPrice(itemTotal)} ₽
                          </span>
                        </div>

                        <div className="flex items-center gap-2.5 ml-auto">
                          <div className="flex items-center gap-1 bg-slate-500/10 rounded-2xl p-1">
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(item.id, -1)}
                              aria-label="Уменьшить количество"
                              className="w-9 h-9 rounded-xl text-[#007aff] hover:bg-white transition-colors cursor-pointer flex items-center justify-center"
                            >
                              <Minus className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <span className="min-w-8 text-center font-bold text-sm text-slate-900 tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(item.id, 1)}
                              disabled={!isAvailable}
                              aria-label="Увеличить количество"
                              className="w-9 h-9 rounded-xl text-[#007aff] hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer flex items-center justify-center"
                            >
                              <Plus className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>

                          <span className="text-slate-500 text-xs tabular-nums whitespace-nowrap">
                            {item.quantity}
                            {maxQty}
                          </span>

                          <button
                            type="button"
                            onClick={() => onRemoveFromCart(item.id)}
                            aria-label="Удалить из корзины"
                            className="w-10 h-10 rounded-xl bg-[#fef2f2] text-[#ff3b30] hover:bg-[#ff3b30] hover:text-white transition-colors cursor-pointer flex items-center justify-center"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>

          {/* Sticky Checkout Summary Card */}
          <aside className="ios-glass-card rounded-[26px] p-5 lg:sticky lg:top-6 space-y-5">
            <div>
              <div className="font-bold text-slate-800 mb-2.5 flex items-center gap-2 text-sm">
                <Ticket className="w-4 h-4 text-[#007aff]" aria-hidden="true" />
                <span>Промокод</span>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  id="promoInput"
                  value={promo}
                  onChange={(e) => setPromo(e.target.value)}
                  placeholder="Введите промокод"
                  className="flex-1 min-w-0 px-3.5 py-2.5 border border-slate-300/80 rounded-2xl text-sm bg-white/95 focus:outline-none focus:border-[#007aff]"
                />
                <button
                  type="button"
                  id="applyPromoBtn"
                  disabled={!promo.trim()}
                  onClick={() => onShowInfo('Промокоды пока недоступны')}
                  className="min-h-[42px] px-3.5 rounded-2xl font-semibold text-sm bg-white border border-slate-300 text-slate-700 hover:border-[#007aff] hover:text-[#007aff] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Gift className="w-4 h-4" aria-hidden="true" />
                  <span>Применить</span>
                </button>
              </div>
              <p className="mt-2 text-xs text-slate-500 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Промокоды будут доступны в следующем обновлении</span>
              </p>
            </div>

            <div className="pt-4 border-t border-slate-200/80 space-y-2">
              <div className="flex justify-between text-sm text-slate-600">
                <span>Доступных товаров</span>
                <span className="font-semibold tabular-nums">{availableCount} шт</span>
              </div>
              <div
                id="cartTotal"
                className="flex justify-between items-baseline text-lg font-extrabold text-slate-900 pt-1"
              >
                <span>Итого</span>
                <span className="text-2xl text-[#007aff] tabular-nums">
                  {formatPrice(total)} ₽
                </span>
              </div>
            </div>

            <motion.button
              type="button"
              id="checkoutBtn"
              whileTap={{ scale: 0.98 }}
              disabled={!hasAvailable || isCreatingOrder}
              onClick={onOpenStockCheck}
              className="w-full min-h-[50px] py-3.5 px-6 rounded-2xl font-bold text-base bg-[#007aff] hover:bg-[#0062cc] disabled:opacity-50 disabled:cursor-not-allowed text-white shadow-[0_10px_24px_rgba(0,122,255,0.32)] disabled:shadow-none transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              <Check className="w-5 h-5" aria-hidden="true" />
              <span>Оформить заказ</span>
            </motion.button>
          </aside>
        </div>
      )}
    </div>
  );
};
