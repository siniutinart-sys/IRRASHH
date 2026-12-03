import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import type { PageId } from '../types';

interface BottomNavProps {
  visible: boolean;
  currentPage: PageId;
  cartCount: number;
  isAdmin: boolean;
  onSelectPage: (page: PageId) => void;
}

interface NavItemConfig {
  id: PageId;
  label: string;
  icon: string;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  visible,
  currentPage,
  cartCount,
  isAdmin,
  onSelectPage,
}) => {
  const barRef = useRef<HTMLDivElement>(null);
  const [isScrubbing, setIsScrubbing] = useState(false);

  if (!visible) return null;

  const items: NavItemConfig[] = [
    { id: 'catalog', label: 'Каталог', icon: 'fas fa-boxes' },
    { id: 'cart', label: 'Корзина', icon: 'fas fa-shopping-cart' },
    { id: 'orders', label: 'Заказы', icon: 'fas fa-clipboard-list' },
    ...(isAdmin ? [{ id: 'adminOrders' as PageId, label: 'Все заказы', icon: 'fas fa-tasks' }] : []),
  ];

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isScrubbing || !barRef.current) return;
    const rect = barRef.current.getBoundingClientRect();
    const relX = Math.max(0, Math.min(rect.width - 1, e.clientX - rect.left));
    const idx = Math.min(items.length - 1, Math.floor((relX / rect.width) * items.length));
    const target = items[idx];
    if (target && target.id !== currentPage) {
      onSelectPage(target.id);
    }
  };

  return (
    <nav
      className="ios26-dock-wrap"
      id="bottomNav"
      aria-label="Основная навигация"
    >
      <motion.div
        ref={barRef}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="ios26-tabbar"
        onPointerDown={(e) => {
          if (e.pointerType === 'touch') setIsScrubbing(true);
        }}
        onPointerMove={handlePointerMove}
        onPointerUp={() => setIsScrubbing(false)}
        onPointerCancel={() => setIsScrubbing(false)}
      >
        {items.map((item) => {
          const isActive = currentPage === item.id;
          return (
            <motion.button
              key={item.id}
              type="button"
              data-page={item.id}
              id={item.id === 'adminOrders' ? 'adminOrdersNav' : undefined}
              onClick={() => onSelectPage(item.id)}
              whileTap={{ scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 450, damping: 28 }}
              aria-current={isActive ? 'page' : undefined}
              className={`ios26-tab-item ${isActive ? 'active' : ''}`}
            >
              {isActive && (
                <motion.span
                  layoutId="ios26-active-lens"
                  className="ios26-active-lens"
                  transition={{
                    type: 'spring',
                    stiffness: 420,
                    damping: 32,
                    mass: 0.78,
                  }}
                />
              )}
              <span className="ios26-tab-icon-wrap">
                <i className={`${item.icon} ios26-tab-icon`} aria-hidden="true" />
                {item.id === 'cart' && cartCount > 0 && (
                  <motion.span
                    key={cartCount}
                    initial={{ scale: 0.65 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 520, damping: 22 }}
                    className="ios26-tab-badge"
                    id="cartBadge"
                  >
                    {cartCount}
                  </motion.span>
                )}
              </span>
              <span className="ios26-tab-label">{item.label}</span>
            </motion.button>
          );
        })}
      </motion.div>
    </nav>
  );
};
