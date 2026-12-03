import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Copy,
  Edit3,
  ImageOff,
  Minus,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { formatPrice } from '../services/firebase';
import {
  QUICK_SEARCH_TERMS,
  type CartItem,
  type FilterType,
  type Product,
} from '../types';

interface CatalogPageProps {
  products: Product[];
  totalProductCount: number;
  loading: boolean;
  isAdmin: boolean;
  cart: CartItem[];
  searchTerm: string;
  currentFilter: FilterType;
  onSearchChange: (term: string) => void;
  onSearchSubmit: (term: string) => void;
  onClearSearch: () => void;
  onFilterChange: (filter: FilterType) => void;
  onAddToCart: (productId: string) => void;
  onUpdateCartQuantity: (productId: string, change: number) => void;
  onEditProduct: (productId: string) => void;
  onDeleteProduct: (productId: string) => void;
  onOpenStatusModal: (productId: string) => void;
  onOpenImage: (url: string, alt: string) => void;
  onCopySku: (sku: string) => void;
}

const FILTER_OPTIONS: Array<{ key: FilterType; label: string }> = [
  { key: 'all', label: 'Все' },
  { key: 'in-stock', label: 'В наличии' },
  { key: 'in-transit', label: 'В пути' },
  { key: 'preorder', label: 'Предзаказ' },
  { key: 'out-of-stock', label: 'Нет в наличии' },
];

const ProductThumbnail: React.FC<{
  src: string;
  alt: string;
  onClick: () => void;
}> = ({ src, alt, onClick }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  return (
    <div
      onClick={failed || !src ? undefined : onClick}
      className={`relative aspect-[4/3] w-full bg-gradient-to-br from-[#e7f1ff] to-[#d9e8ff] overflow-hidden group ${
        failed || !src ? '' : 'cursor-pointer'
      }`}
    >
      {!failed && src ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center text-[#007aff]/55 gap-2 p-4 text-center">
          <ImageOff className="w-8 h-8" aria-hidden="true" />
          <span className="text-xs font-semibold text-slate-500">Нет фото</span>
        </div>
      )}
    </div>
  );
};

export const CatalogPage: React.FC<CatalogPageProps> = ({
  products,
  totalProductCount,
  loading,
  isAdmin,
  cart,
  searchTerm,
  currentFilter,
  onSearchChange,
  onSearchSubmit,
  onClearSearch,
  onFilterChange,
  onAddToCart,
  onUpdateCartQuantity,
  onEditProduct,
  onDeleteProduct,
  onOpenStatusModal,
  onOpenImage,
  onCopySku,
}) => {
  const [quickSearchVisible, setQuickSearchVisible] = useState(false);
  const [copiedSku, setCopiedSku] = useState<string | null>(null);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  const handleCopy = (sku: string) => {
    if (!sku) return;
    onCopySku(sku);
    setCopiedSku(sku);
    window.setTimeout(() => setCopiedSku((prev) => (prev === sku ? null : prev)), 1400);
  };

  const handleAdd = (productId: string) => {
    onAddToCart(productId);
    setJustAddedId(productId);
    window.setTimeout(() => setJustAddedId((prev) => (prev === productId ? null : prev)), 850);
  };

  return (
    <div id="catalogPage" className="space-y-5">
      {/* iOS 26 Glass Hero Showcase */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="relative rounded-[28px] overflow-hidden min-h-[180px] sm:min-h-[220px] shadow-[0_18px_42px_rgba(12,42,96,0.14)] border border-white/80"
      >
        <img
          src="/src/assets/images/hero_bazaar_harvest_1796297865783.jpg"
          alt="Каталог товаров Восточный Базар"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#071c42]/88 via-[#0d3373]/62 to-[#007aff]/20" />
        <div className="relative z-10 p-6 sm:p-8 flex flex-col justify-end min-h-[180px] sm:min-h-[220px] max-w-2xl text-white">
          <div className="text-xs font-semibold tracking-wider uppercase text-[#bfdbfe] mb-1.5 flex items-center gap-2">
            <span>Каталог магазина</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{totalProductCount} позиций</span>
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold leading-tight text-balance">
            Свежие семена и урожай к вашему сезону
          </h1>
          <p className="text-sm text-white/85 mt-2 max-w-[46ch]">
            Ищите по названию или 9-значному артикулу, проверяйте наличие на складе и оформляйте заказ в один клик.
          </p>
        </div>
      </motion.section>

      {/* Existing Catalog Search Bar & Filter Controls */}
      <section className="ios-glass-card rounded-[26px] p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <input
              type="text"
              id="searchInput"
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              onFocus={() => setQuickSearchVisible(true)}
              onBlur={() => {
                window.setTimeout(() => setQuickSearchVisible(false), 180);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  onSearchSubmit(searchTerm);
                  setQuickSearchVisible(false);
                }
              }}
              placeholder="🔍 Поиск по названию или артикулу..."
              autoComplete="off"
              className="w-full min-h-[48px] px-4 py-3 rounded-2xl border border-slate-300/80 text-base bg-white/95 focus:outline-none focus:border-[#007aff] focus:ring-4 focus:ring-[#007aff]/15 transition-all"
            />
          </div>

          <div className="flex gap-2.5 sm:w-auto">
            <button
              type="button"
              id="clearSearchBtn"
              onClick={onClearSearch}
              className="flex-1 sm:flex-initial min-h-[48px] py-3 px-4 rounded-2xl font-semibold text-sm bg-white/95 border border-slate-300/90 text-slate-700 hover:border-[#007aff] hover:text-[#007aff] transition-colors cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
              <span>Очистить</span>
            </button>
            <button
              type="button"
              id="searchBtn"
              onClick={() => {
                onSearchSubmit(searchTerm);
                setQuickSearchVisible(false);
              }}
              className="flex-1 sm:flex-initial min-h-[48px] py-3 px-5 rounded-2xl font-semibold text-sm bg-[#007aff] hover:bg-[#0062cc] text-white shadow-[0_8px_20px_rgba(0,122,255,0.28)] transition-colors cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>Найти</span>
            </button>
          </div>
        </div>

        <AnimatePresence>
          {quickSearchVisible && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="flex flex-wrap gap-2 p-3.5 bg-white/95 rounded-2xl mb-4 border border-slate-200/80 shadow-sm"
              id="quickSearchPanel"
            >
              {QUICK_SEARCH_TERMS.map((term) => (
                <button
                  key={term}
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    onSearchChange(term);
                    onSearchSubmit(term);
                    setQuickSearchVisible(false);
                  }}
                  className="px-3.5 py-2 min-h-[38px] bg-[#eef4ff] hover:bg-[#007aff] text-slate-700 hover:text-white rounded-full text-[13px] font-semibold transition-colors cursor-pointer"
                >
                  {term}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pt-1">
          <div
            className="flex flex-wrap items-center gap-1 bg-slate-500/10 p-1 rounded-2xl"
            role="tablist"
            aria-label="Фильтр товаров"
          >
            {FILTER_OPTIONS.map((tab) => {
              const active = currentFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-filter={tab.key}
                  onClick={() => onFilterChange(tab.key)}
                  className={`relative min-h-[40px] px-3.5 py-2 rounded-xl font-semibold text-[13px] transition-colors cursor-pointer whitespace-nowrap shrink-0 z-10 ${
                    active ? 'text-[#007aff]' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="catalog-filter-pill"
                      transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                      className="absolute inset-0 bg-white rounded-xl shadow-[0_2px_8px_rgba(12,42,96,0.08)] -z-10"
                    />
                  )}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div
            id="filterStats"
            className="text-sm font-medium text-slate-600 flex items-center gap-2 whitespace-nowrap px-1"
          >
            <span>Найдено товаров:</span>
            <span
              id="filterStatsCount"
              className="font-bold text-[#007aff] tabular-nums"
            >
              {products.length}
            </span>
          </div>
        </div>
      </section>

      {/* Product Grid */}
      <div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
        id="productGrid"
      >
        {loading && products.length === 0 ? (
          [0, 1, 2, 3, 4, 5].map((idx) => (
            <div
              key={idx}
              className="ios-glass-card rounded-[24px] overflow-hidden min-h-[380px]"
            >
              <div className="aspect-[4/3] skeleton-shimmer" />
              <div className="h-4 mx-5 my-4 rounded-lg skeleton-shimmer w-[68%]" />
              <div className="h-3.5 mx-5 my-3 rounded-lg skeleton-shimmer w-[88%]" />
              <div className="h-4 mx-5 my-4 rounded-lg skeleton-shimmer w-[42%]" />
            </div>
          ))
        ) : products.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="col-span-full ios-glass-card rounded-[26px] text-center py-16 px-5 text-slate-500"
          >
            <Search className="w-12 h-12 mx-auto mb-4 opacity-40" aria-hidden="true" />
            <h3 className="text-xl font-bold mb-1.5 text-slate-800">Товары не найдены</h3>
            <p className="text-sm mb-5">
              Попробуйте изменить поисковый запрос или переключить фильтр
            </p>
            {(searchTerm || currentFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  onClearSearch();
                  onFilterChange('all');
                }}
                className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-[#007aff] text-white font-semibold text-sm cursor-pointer hover:bg-[#0062cc] transition-colors"
              >
                Сбросить фильтры
              </button>
            )}
          </motion.div>
        ) : (
          products.map((product, index) => {
            const isAvailable =
              product.status === 'in-stock' &&
              (product.quantity == null || product.quantity > 0);
            const cartEntry = cart.find((c) => c.id === product.firebaseKey);
            const inCartQty = cartEntry?.quantity || 0;
            const isJustAdded = justAddedId === product.firebaseKey;

            let stockBarColor = 'bg-[#007aff] w-full';
            let stockTextColor = 'text-[#007aff]';
            if (product.quantity != null && product.quantity <= 3) {
              stockBarColor = 'bg-[#ff3b30] w-[22%]';
              stockTextColor = 'text-[#dc2626]';
            } else if (product.quantity != null && product.quantity <= 10) {
              stockBarColor = 'bg-[#30d158] w-[62%]';
              stockTextColor = 'text-[#15803d]';
            }

            const statusTag =
              product.status === 'out-of-stock'
                ? { label: 'Нет в наличии', tone: 'bg-[#fef2f2]/95 text-[#dc2626]' }
                : product.status === 'preorder'
                  ? { label: 'Предзаказ', tone: 'bg-[#fffbeb]/95 text-[#b45309]' }
                  : product.status === 'in-transit'
                    ? { label: 'В пути', tone: 'bg-[#eff6ff]/95 text-[#0051d5]' }
                    : null;

            return (
              <motion.article
                key={product.firebaseKey}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.28,
                  delay: Math.min(index * 0.025, 0.24),
                  ease: [0.22, 1, 0.36, 1],
                }}
                whileHover={{ y: -4 }}
                className="ios-glass-card rounded-[24px] overflow-hidden flex flex-col transition-shadow duration-300 hover:shadow-[0_22px_46px_rgba(12,42,96,0.14)]"
              >
                <div className="relative">
                  <ProductThumbnail
                    src={product.image}
                    alt={product.name}
                    onClick={() => onOpenImage(product.image, product.name)}
                  />
                  {statusTag && (
                    <span
                      className={`absolute top-3 right-3 px-2.5 py-1 rounded-xl text-xs font-bold shadow-sm backdrop-blur-md ${statusTag.tone}`}
                    >
                      {statusTag.label}
                    </span>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-2">
                    <button
                      type="button"
                      onClick={() => handleCopy(product.sku)}
                      title="Скопировать артикул"
                      className="inline-flex items-center gap-1.5 hover:text-[#007aff] transition-colors cursor-pointer tabular-nums"
                    >
                      <span>Арт. {product.sku || '—'}</span>
                      {copiedSku === product.sku && product.sku ? (
                        <Check className="w-3.5 h-3.5 text-[#30d158]" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3 h-3 opacity-60" aria-hidden="true" />
                      )}
                    </button>
                    {product.createdAt && <span className="truncate">{product.createdAt}</span>}
                  </div>

                  <h3 className="text-base font-bold text-slate-900 mb-1.5 leading-snug">
                    {product.name}
                  </h3>
                  <p className="text-slate-600 text-[13.5px] mb-4 leading-relaxed line-clamp-3 flex-1">
                    {product.description}
                  </p>

                  {product.quantity != null &&
                    product.status === 'in-stock' &&
                    product.quantity > 0 && (
                      <div className="mb-4">
                        <div className={`flex justify-between text-xs font-semibold mb-1.5 ${stockTextColor}`}>
                          <span>В наличии · {product.quantity} шт</span>
                        </div>
                        <div className="h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full transition-all duration-300 ${stockBarColor}`} />
                        </div>
                      </div>
                    )}

                  <div className="pt-3 border-t border-slate-200/70 mt-auto flex items-center justify-between gap-3">
                    <div className="text-xl font-extrabold text-[#007aff] tabular-nums whitespace-nowrap">
                      {formatPrice(product.price)} ₽
                    </div>

                    {isAdmin ? (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEditProduct(product.firebaseKey)}
                          className="w-10 h-10 rounded-xl bg-[#fffbeb] text-[#b45309] hover:bg-[#fef3c7] transition-colors cursor-pointer flex items-center justify-center"
                          aria-label="Редактировать"
                          title="Редактировать"
                        >
                          <Edit3 className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenStatusModal(product.firebaseKey)}
                          className="w-10 h-10 rounded-xl bg-[#eff6ff] text-[#007aff] hover:bg-[#dbeafe] transition-colors cursor-pointer flex items-center justify-center"
                          aria-label="Изменить статус"
                          title="Изменить статус"
                        >
                          <RefreshCw className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteProduct(product.firebaseKey)}
                          className="w-10 h-10 rounded-xl bg-[#fef2f2] text-[#ff3b30] hover:bg-[#fee2e2] transition-colors cursor-pointer flex items-center justify-center"
                          aria-label="Удалить"
                          title="Удалить"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    ) : inCartQty > 0 ? (
                      <div className="flex items-center gap-1 bg-[#e8f2ff] border border-[#007aff]/20 rounded-2xl p-1">
                        <button
                          type="button"
                          onClick={() => onUpdateCartQuantity(product.firebaseKey, -1)}
                          aria-label="Уменьшить количество"
                          className="w-9 h-9 rounded-xl text-[#007aff] hover:bg-white transition-colors cursor-pointer flex items-center justify-center"
                        >
                          <Minus className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <span className="min-w-7 text-center font-bold text-sm text-[#0051d5] tabular-nums">
                          {inCartQty}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAdd(product.firebaseKey)}
                          aria-label="Добавить еще"
                          className="w-9 h-9 rounded-xl bg-[#007aff] text-white hover:bg-[#0062cc] transition-colors cursor-pointer flex items-center justify-center"
                        >
                          <Plus className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    ) : (
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleAdd(product.firebaseKey)}
                        disabled={!isAvailable}
                        className="min-h-[44px] px-4 py-2.5 bg-[#007aff] hover:bg-[#0062cc] disabled:bg-slate-300 disabled:text-slate-600 disabled:cursor-not-allowed text-white rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-[0_6px_16px_rgba(0,122,255,0.28)] disabled:shadow-none cursor-pointer whitespace-nowrap"
                      >
                        {isJustAdded ? (
                          <Check className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                        )}
                        <span>{isAvailable ? 'В корзину' : 'Недоступно'}</span>
                      </motion.button>
                    )}
                  </div>
                </div>
              </motion.article>
            );
          })
        )}
      </div>
    </div>
  );
};
