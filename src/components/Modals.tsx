import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ImageOff,
  Info,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import { formatPrice } from '../services/firebase';
import type {
  NotificationItem,
  ProductStatus,
  StockAvailableItem,
  StockUnavailableItem,
} from '../types';

const StockItemThumb: React.FC<{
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
      onClick={onClick}
      onError={() => setFailed(true)}
      className="w-12 h-12 rounded-xl object-cover cursor-pointer shrink-0 ring-1 ring-white/80"
    />
  );
};

interface StatusModalProps {
  open: boolean;
  onClose: () => void;
  onSelectStatus: (status: ProductStatus) => void;
}

export const StatusModal: React.FC<StatusModalProps> = ({
  open,
  onClose,
  onSelectStatus,
}) => {
  if (!open) return null;

  const options: Array<{
    status: ProductStatus;
    label: string;
    icon: React.ReactNode;
    bg: string;
    color: string;
    border: string;
  }> = [
    {
      status: 'in-stock',
      label: 'В наличии',
      icon: <CheckCircle2 className="w-5 h-5" aria-hidden="true" />,
      bg: '#ecfdf3',
      color: '#15803d',
      border: 'rgba(22, 163, 74, 0.16)',
    },
    {
      status: 'in-transit',
      label: 'В пути',
      icon: <Truck className="w-5 h-5" aria-hidden="true" />,
      bg: '#e8f2ff',
      color: '#0051d5',
      border: 'rgba(0, 122, 255, 0.18)',
    },
    {
      status: 'preorder',
      label: 'Предзаказ',
      icon: <AlertCircle className="w-5 h-5" aria-hidden="true" />,
      bg: '#fff8eb',
      color: '#b45309',
      border: 'rgba(245, 158, 11, 0.2)',
    },
    {
      status: 'out-of-stock',
      label: 'Нет в наличии',
      icon: <XCircle className="w-5 h-5" aria-hidden="true" />,
      bg: '#fff1f0',
      color: '#dc2626',
      border: 'rgba(255, 59, 48, 0.18)',
    },
  ];

  return (
    <div
      id="statusModal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 bg-slate-950/45 backdrop-blur-md flex items-center justify-center z-[2000] p-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="bg-white/92 backdrop-blur-2xl border border-white/90 rounded-[28px] max-w-[440px] w-full max-h-[90vh] overflow-y-auto shadow-[0_30px_80px_rgba(12,42,96,0.28)]"
      >
        <div className="px-6 py-4 border-b border-slate-200/70 flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900">Изменить статус</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="w-9 h-9 rounded-full bg-slate-100/80 hover:bg-slate-200 text-slate-600 cursor-pointer flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
        <div className="p-6 grid gap-2.5">
          {options.map((opt) => (
            <button
              key={opt.status}
              type="button"
              onClick={() => onSelectStatus(opt.status)}
              style={{
                background: opt.bg,
                color: opt.color,
                borderColor: opt.border,
              }}
              className="p-4 rounded-2xl border font-semibold text-left flex items-center gap-3 hover:translate-x-1 active:scale-[0.98] transition-all cursor-pointer"
            >
              {opt.icon}
              <span>{opt.label}</span>
            </button>
          ))}
        </div>
      </motion.div>
    </div>
  );
};

interface StockCheckModalProps {
  open: boolean;
  loading: boolean;
  availableItems: StockAvailableItem[];
  unavailableItems: StockUnavailableItem[];
  onClose: () => void;
  onConfirmOrder: () => void;
  onOpenImage: (url: string, alt: string) => void;
}

export const StockCheckModal: React.FC<StockCheckModalProps> = ({
  open,
  loading,
  availableItems,
  unavailableItems,
  onClose,
  onConfirmOrder,
  onOpenImage,
}) => {
  if (!open) return null;

  const total = availableItems.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return (
    <div
      id="stockCheckModal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 bg-slate-950/45 backdrop-blur-md flex items-center justify-center z-[2000] p-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="bg-white/92 backdrop-blur-2xl border border-white/90 rounded-[28px] max-w-[580px] w-full max-h-[90vh] overflow-y-auto shadow-[0_30px_80px_rgba(12,42,96,0.28)]"
      >
        <div className="px-6 py-4 border-b border-slate-200/70 flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900">Проверка наличия</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="w-9 h-9 rounded-full bg-slate-100/80 hover:bg-slate-200 text-slate-600 cursor-pointer flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
        <div className="p-6">
          {loading ? (
            <div className="text-center py-10 flex flex-col items-center">
              <div className="w-8 h-8 border-[3px] border-[#007aff]/20 border-t-[#007aff] rounded-full animate-spin" />
              <p className="mt-3 text-slate-600 font-medium">Проверяем наличие товаров...</p>
            </div>
          ) : (
            <div>
              {unavailableItems.length > 0 && (
                <div className="mb-5">
                  <div className="font-bold mb-3 flex items-center gap-2 text-[#ff3b30] text-sm">
                    <XCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Недоступные товары</span>
                  </div>
                  <div className="max-h-[260px] overflow-y-auto space-y-2">
                    {unavailableItems.map((item, idx) => (
                      <div
                        key={`${item.id}-${idx}`}
                        className="flex items-center gap-3 p-3 bg-[#fff1f0] border border-[#ff3b30]/15 rounded-2xl"
                      >
                        <StockItemThumb
                          src={item.image}
                          alt={item.name}
                          onClick={() => item.image && onOpenImage(item.image, item.name)}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-sm text-slate-900 truncate">
                            {item.name}
                          </div>
                          <div className="text-xs text-[#dc2626] font-medium">
                            {item.reason} {item.quantity ? `(${item.quantity} шт)` : ''}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {availableItems.length > 0 ? (
                <>
                  <div className="mb-5">
                    <div className="font-bold mb-3 flex items-center gap-2 text-[#007aff] text-sm">
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      <span>Доступные товары</span>
                    </div>
                    <div className="max-h-[260px] overflow-y-auto space-y-2">
                      {availableItems.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center gap-3 p-3 bg-[#f1f6ff] border border-[#007aff]/12 rounded-2xl"
                        >
                          <StockItemThumb
                            src={item.image}
                            alt={item.name}
                            onClick={() => item.image && onOpenImage(item.image, item.name)}
                          />
                          <div className="flex-1 min-w-0">
                            <div className="font-semibold text-sm text-slate-900 truncate">
                              {item.name}
                            </div>
                            <div className="text-[#007aff] font-semibold text-xs tabular-nums">
                              {formatPrice(item.price)} ₽ × {item.quantity} шт
                              {item.originalQuantity && (
                                <span className="text-[#d97706]">
                                  {' '}
                                  (запрошено {item.originalQuantity})
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-gradient-to-r from-[#0051d5] via-[#007aff] to-[#0a84ff] text-white p-4 rounded-2xl my-4 text-center shadow-[0_12px_28px_rgba(0,122,255,0.28)]">
                    <span className="text-lg font-bold tabular-nums">
                      Итого к оплате: {formatPrice(total)} ₽
                    </span>
                  </div>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={onConfirmOrder}
                      className="flex-1 min-h-[48px] py-3 px-5 rounded-2xl font-bold bg-[#007aff] hover:bg-[#0062cc] text-white shadow-[0_10px_22px_rgba(0,122,255,0.26)] cursor-pointer inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>Продолжить</span>
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="flex-1 min-h-[48px] py-3 px-5 rounded-2xl font-bold bg-white/85 border border-slate-200 text-slate-700 hover:border-[#007aff]/40 hover:text-[#007aff] cursor-pointer inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                      <span>Отмена</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="text-center py-6">
                  <p className="text-slate-600 mb-4">Нет доступных товаров для заказа</p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[44px] py-2.5 px-6 rounded-2xl font-bold bg-white border border-slate-200 text-slate-700 hover:border-[#007aff]/40 hover:text-[#007aff] cursor-pointer transition-colors"
                  >
                    Вернуться в корзину
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

interface ImageModalProps {
  image: { url: string; alt: string } | null;
  onClose: () => void;
}

export const ImageModal: React.FC<ImageModalProps> = ({ image, onClose }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [image?.url]);

  if (!image) return null;

  return (
    <div
      id="imageModal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 bg-slate-950/75 backdrop-blur-md flex items-center justify-center z-[2000] p-4"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Закрыть изображение"
        className="absolute top-5 right-5 w-11 h-11 rounded-full bg-white/20 backdrop-blur-xl border border-white/30 text-white hover:bg-white/30 cursor-pointer z-10 flex items-center justify-center transition-colors"
      >
        <X className="w-5 h-5" aria-hidden="true" />
      </button>
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.22 }}
        className="max-w-[90vw] max-h-[90vh]"
      >
        {failed || !image.url ? (
          <div className="w-64 h-64 rounded-3xl bg-white/90 flex flex-col items-center justify-center gap-2 text-slate-500 p-6">
            <ImageOff className="w-8 h-8 text-[#007aff]/60" aria-hidden="true" />
            <span className="text-sm font-medium">Изображение недоступно</span>
          </div>
        ) : (
          <img
            src={image.url}
            alt={image.alt}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="w-full h-auto max-h-[85vh] object-contain rounded-[26px] shadow-[0_30px_80px_rgba(0,0,0,0.5)]"
          />
        )}
      </motion.div>
    </div>
  );
};

interface OrderSuccessModalProps {
  orderNumber: string | null;
  onClose: () => void;
  onCopyOrderNumber: (orderNumber: string) => void;
}

export const OrderSuccessModal: React.FC<OrderSuccessModalProps> = ({
  orderNumber,
  onClose,
  onCopyOrderNumber,
}) => {
  if (!orderNumber) return null;

  return (
    <div
      id="orderSuccessModal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 bg-slate-950/45 backdrop-blur-md flex items-center justify-center z-[2000] p-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="bg-white/92 backdrop-blur-2xl border border-white/90 rounded-[30px] max-w-[440px] w-full shadow-[0_30px_80px_rgba(12,42,96,0.28)]"
      >
        <div className="p-8 text-center">
          <div className="w-16 h-16 rounded-[22px] bg-[#e8f2ff] text-[#007aff] mx-auto mb-5 flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
            <CheckCircle2 className="w-9 h-9" aria-hidden="true" />
          </div>
          <h2 className="font-display text-3xl font-extrabold text-slate-900 mb-2">
            Заказ создан!
          </h2>
          <p className="text-slate-600 text-sm">Ваш номер заказа:</p>
          <div className="text-4xl font-extrabold text-[#007aff] my-3 tabular-nums tracking-tight">
            {orderNumber}
          </div>
          <p className="text-[#b45309] text-sm font-medium mb-6">
            Сохраните этот номер для отслеживания статуса сборки
          </p>
          <button
            type="button"
            onClick={() => onCopyOrderNumber(orderNumber)}
            className="w-full min-h-[48px] py-3 px-6 rounded-2xl font-bold bg-[#007aff] hover:bg-[#0062cc] text-white mb-2.5 shadow-[0_10px_24px_rgba(0,122,255,0.28)] cursor-pointer inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Copy className="w-4 h-4" aria-hidden="true" />
            <span>Скопировать номер</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[46px] py-3 px-6 rounded-2xl font-bold bg-white/85 border border-slate-200 text-slate-700 hover:border-[#007aff]/40 hover:text-[#007aff] cursor-pointer inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>Закрыть</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};

interface ConfirmModalProps {
  dialog: { title: string; message: string; onConfirm: () => void } | null;
  onClose: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({ dialog, onClose }) => {
  if (!dialog) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 bg-slate-950/45 backdrop-blur-md flex items-center justify-center z-[2100] p-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="bg-white/92 backdrop-blur-2xl border border-white/90 rounded-[28px] max-w-[420px] w-full p-6 shadow-[0_30px_80px_rgba(12,42,96,0.28)]"
      >
        <h3 className="text-lg font-bold text-slate-900 mb-2">{dialog.title}</h3>
        <p className="text-slate-600 text-sm mb-6">{dialog.message}</p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => {
              dialog.onConfirm();
              onClose();
            }}
            className="flex-1 min-h-[44px] py-2.5 px-4 rounded-2xl font-bold bg-[#ff3b30] hover:bg-[#dc2626] text-white cursor-pointer transition-colors"
          >
            Удалить
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] py-2.5 px-4 rounded-2xl font-bold bg-white/85 border border-slate-200 text-slate-700 hover:border-[#007aff]/40 hover:text-[#007aff] cursor-pointer transition-colors"
          >
            Отмена
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export const ToastNotifications: React.FC<{ items: NotificationItem[] }> = ({
  items,
}) => {
  const styles: Record<
    NotificationItem['type'],
    { bg: string; icon: React.ReactNode }
  > = {
    success: {
      bg: 'bg-[#16a34a]/92 border-white/30',
      icon: <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />,
    },
    error: {
      bg: 'bg-[#ff3b30]/92 border-white/30',
      icon: <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />,
    },
    warning: {
      bg: 'bg-[#f59e0b]/92 border-white/30',
      icon: <AlertTriangle className="w-5 h-5 shrink-0" aria-hidden="true" />,
    },
    info: {
      bg: 'bg-[#007aff]/92 border-white/30',
      icon: <Info className="w-5 h-5 shrink-0" aria-hidden="true" />,
    },
  };

  return (
    <div
      id="notificationContainer"
      className="fixed top-5 right-4 left-4 sm:left-auto z-[3000] flex flex-col gap-2.5 sm:max-w-[350px] pointer-events-none"
    >
      <AnimatePresence>
        {items.map((n) => (
          <motion.div
            key={n.id}
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 32 }}
            transition={{ duration: 0.22 }}
            className={`px-4 py-3.5 rounded-2xl border backdrop-blur-xl text-white font-semibold text-sm shadow-[0_14px_34px_rgba(12,42,96,0.22)] flex items-center gap-3 ${styles[n.type].bg}`}
          >
            {styles[n.type].icon}
            <span>{n.message}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
