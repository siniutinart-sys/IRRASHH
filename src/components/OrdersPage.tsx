import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Calculator,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardList,
  ImageOff,
  ListChecks,
  PackageOpen,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { formatPrice, getOrderStatus } from '../services/firebase';
import { ORDER_STATUS_LABEL, type Order, type OrderStatus } from '../types';

interface OrdersPageProps {
  mode: 'user' | 'admin';
  orders: Order[];
  deductedOrders: Record<string, boolean>;
  onOpenImage: (url: string, alt: string) => void;
  onStartAssembling?: (order: Order) => void;
  onMarkReady?: (order: Order) => void;
  onDeductOrder?: (order: Order) => void;
  onDeleteOrder?: (order: Order) => void;
}

const PROGRESS_STEPS: Array<{ key: OrderStatus; label: string }> = [
  { key: 'placed', label: 'Оформлен' },
  { key: 'assembling', label: 'Сборка' },
  { key: 'ready', label: 'Готов' },
];

const STATUS_BADGE_STYLE: Record<OrderStatus, string> = {
  placed: 'bg-[#e8f2ff] text-[#0051d5]',
  assembling: 'bg-[#fff5e5] text-[#b45309]',
  ready: 'bg-[#e8f8ed] text-[#15803d]',
};

const OrderItemThumb: React.FC<{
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
      <div className="w-12 h-12 rounded-xl bg-[#e7f1ff] text-[#007aff]/60 flex items-center justify-center shrink-0">
        <ImageOff className="w-4 h-4" aria-hidden="true" />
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
      className="w-12 h-12 rounded-xl object-cover cursor-pointer shrink-0 hover:scale-105 transition-transform"
    />
  );
};

export const OrdersPage: React.FC<OrdersPageProps> = ({
  mode,
  orders,
  deductedOrders,
  onOpenImage,
  onStartAssembling,
  onMarkReady,
  onDeductOrder,
  onDeleteOrder,
}) => {
  const sorted = [...orders].sort((a, b) => {
    const sa = getOrderStatus(a);
    const sb = getOrderStatus(b);
    const priority: Record<OrderStatus, number> =
      mode === 'admin'
        ? { assembling: 0, ready: 1, placed: 2 }
        : { assembling: 0, placed: 1, ready: 2 };
    const pa = priority[sa] ?? 99;
    const pb = priority[sb] ?? 99;
    if (pa !== pb) return pa - pb;
    return (b.orderNumber || '').localeCompare(a.orderNumber || '');
  });

  return (
    <div id={mode === 'admin' ? 'adminOrdersPage' : 'ordersPage'} className="space-y-5">
      <div className="flex items-baseline justify-between flex-wrap gap-2">
        <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 flex items-center gap-3">
          {mode === 'admin' ? (
            <ListChecks className="w-7 h-7 text-[#007aff]" aria-hidden="true" />
          ) : (
            <ClipboardList className="w-7 h-7 text-[#007aff]" aria-hidden="true" />
          )}
          <span>{mode === 'admin' ? 'Все заказы' : 'Мои заказы'}</span>
        </h2>
        {sorted.length > 0 && (
          <span className="text-sm text-slate-600 font-medium tabular-nums">
            Всего заказов: {sorted.length}
          </span>
        )}
      </div>

      {sorted.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="ios-glass-card rounded-[28px] text-center py-16 px-5 text-slate-500"
        >
          {mode === 'admin' ? (
            <ListChecks className="w-14 h-14 mx-auto mb-4 opacity-35 text-[#007aff]" aria-hidden="true" />
          ) : (
            <ClipboardList className="w-14 h-14 mx-auto mb-4 opacity-35 text-[#007aff]" aria-hidden="true" />
          )}
          <h3 className="text-xl font-bold mb-1.5 text-slate-800">Заказов пока нет</h3>
          <p className="text-sm">
            {mode === 'admin'
              ? 'Ожидание новых заказов от покупателей'
              : 'Создайте свой первый заказ из корзины'}
          </p>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {sorted.map((order, idx) => {
            const status = getOrderStatus(order);
            const currentIndex = PROGRESS_STEPS.findIndex((s) => s.key === status);
            const isDeducted = Boolean(deductedOrders[order.orderNumber] || order.deducted);
            const safeItems = Array.isArray(order.items) ? order.items : [];
            const totalItems =
              order.totalItems ||
              safeItems.reduce((sum, item) => sum + (item.quantity || 0), 0);

            return (
              <motion.article
                key={order.firebaseKey || `${order.orderNumber}-${idx}`}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.28,
                  delay: Math.min(idx * 0.04, 0.24),
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="ios-glass-card rounded-[24px] p-5 flex flex-col"
              >
                <div className="flex justify-between items-center mb-2 gap-3 flex-wrap">
                  <span className="text-lg font-extrabold text-[#007aff] tabular-nums">
                    Заказ № {order.orderNumber}
                  </span>
                  <span
                    className={`px-3 py-1 rounded-xl text-xs font-bold ${STATUS_BADGE_STYLE[status]}`}
                  >
                    {ORDER_STATUS_LABEL[status]}
                  </span>
                </div>

                <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2 mb-3">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                    {order.createdAt}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-slate-700 tabular-nums">
                    {totalItems} шт · {formatPrice(order.total)} ₽
                  </span>
                  {mode === 'admin' && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 truncate max-w-[160px]">
                        <Smartphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        {order.deviceId}
                      </span>
                    </>
                  )}
                </div>

                <div className="order-progress">
                  {PROGRESS_STEPS.map((step, i) => {
                    const isDone = i < currentIndex;
                    const isActive = i === currentIndex;
                    return (
                      <React.Fragment key={step.key}>
                        <div
                          className={`progress-step ${isDone ? 'done' : ''} ${
                            isActive ? 'active' : ''
                          }`}
                        >
                          <div className="progress-step-circle">
                            {isDone && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                          </div>
                          <div className="progress-step-label">{step.label}</div>
                        </div>
                        {i < PROGRESS_STEPS.length - 1 && (
                          <div className={`progress-line ${isDone ? 'done' : ''}`} />
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>

                <div className="divide-y divide-slate-200/70 mb-4 flex-1">
                  {safeItems.map((item, itemIdx) => (
                    <div
                      key={`${item.id}-${itemIdx}`}
                      className="flex items-center gap-3 py-2.5"
                    >
                      <OrderItemThumb
                        src={item.image}
                        alt={item.name}
                        onClick={() => onOpenImage(item.image, item.name)}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-sm text-slate-900 truncate">
                          {item.name}
                        </div>
                        <div className="text-xs text-slate-500 tabular-nums">
                          {item.quantity} шт × {formatPrice(item.price)} ₽
                        </div>
                      </div>
                      <div className="font-bold text-sm text-[#007aff] tabular-nums">
                        {formatPrice(item.price * item.quantity)} ₽
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex justify-between items-baseline font-bold pt-3 border-t border-slate-200/80">
                  <span className="text-sm text-slate-600">Общая стоимость</span>
                  <span className="text-lg text-[#007aff] tabular-nums">
                    {formatPrice(order.total)} ₽
                  </span>
                </div>

                {(order.readyAt || (mode === 'admin' && isDeducted)) && (
                  <div className="text-xs text-slate-500 mt-2 space-y-1">
                    {order.readyAt && (
                      <div className="flex items-center gap-1.5 text-[#15803d] font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Готов: {order.readyAt}</span>
                      </div>
                    )}
                    {mode === 'admin' && isDeducted && (
                      <div className="flex items-center gap-1.5 text-[#15803d] font-medium">
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Товары списаны со склада</span>
                      </div>
                    )}
                  </div>
                )}

                {mode === 'admin' && (
                  <div className="flex gap-2 flex-wrap mt-4 pt-3 border-t border-slate-200/70">
                    {status === 'placed' && onStartAssembling && (
                      <button
                        type="button"
                        onClick={() => onStartAssembling(order)}
                        className="min-h-[40px] py-2 px-4 rounded-xl font-semibold text-xs bg-[#ff9f0a] hover:bg-[#e68a00] text-white transition-colors cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <PackageOpen className="w-4 h-4" aria-hidden="true" />
                        <span>Начать сборку</span>
                      </button>
                    )}

                    {status === 'assembling' && onMarkReady && (
                      <button
                        type="button"
                        onClick={() => onMarkReady(order)}
                        className="min-h-[40px] py-2 px-4 rounded-xl font-semibold text-xs bg-[#30d158] hover:bg-[#22b548] text-white transition-colors cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <Check className="w-4 h-4" aria-hidden="true" />
                        <span>Заказ готов</span>
                      </button>
                    )}

                    {status === 'ready' && (
                      <>
                        {!isDeducted && onDeductOrder ? (
                          <button
                            type="button"
                            onClick={() => onDeductOrder(order)}
                            className="min-h-[40px] py-2 px-4 rounded-xl font-semibold text-xs bg-[#007aff] hover:bg-[#0062cc] text-white transition-colors cursor-pointer inline-flex items-center gap-1.5"
                          >
                            <Calculator className="w-4 h-4" aria-hidden="true" />
                            <span>Списать товар</span>
                          </button>
                        ) : (
                          <span className="text-[#15803d] font-bold text-xs inline-flex items-center gap-1.5 py-2 px-3 bg-[#e8f8ed] rounded-xl">
                            <Check className="w-4 h-4" aria-hidden="true" />
                            <span>Товар списан</span>
                          </span>
                        )}

                        {onDeleteOrder && (
                          <button
                            type="button"
                            onClick={() => onDeleteOrder(order)}
                            className="min-h-[40px] py-2 px-4 rounded-xl font-semibold text-xs bg-[#ff3b30] hover:bg-[#d92b21] text-white transition-colors cursor-pointer inline-flex items-center gap-1.5"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                            <span>Удалить заказ</span>
                          </button>
                        )}
                      </>
                    )}
                  </div>
                )}
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
};
