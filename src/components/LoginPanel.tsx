import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Lock, LogIn, ShoppingBag, Store, User } from 'lucide-react';

interface LoginPanelProps {
  onLoginVisitor: () => void;
  onLoginAdmin: (username: string, password: string) => boolean;
}

export const LoginPanel: React.FC<LoginPanelProps> = ({
  onLoginVisitor,
  onLoginAdmin,
}) => {
  const [mode, setMode] = useState<'visitor' | 'admin'>('visitor');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLoginAdmin(username, password);
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 sm:p-6"
      id="loginPanel"
    >
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="ios-glass-card rounded-[32px] max-w-[920px] w-full overflow-hidden grid grid-cols-1 lg:grid-cols-2 items-stretch"
      >
        {/* Left Visual Showcase */}
        <div className="relative min-h-[210px] lg:min-h-[500px] bg-[#dbeafe] overflow-hidden">
          <img
            src="/src/assets/images/login_botanical_still_1796297866233.jpg"
            alt="Восточный Базар — отборные семена и свежие овощи"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover lg:h-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#081d45]/85 via-[#0f357a]/35 to-[#007aff]/10 flex flex-col justify-end p-6 sm:p-8 text-white">
            <p className="text-xs tracking-wider uppercase text-[#bfdbfe] mb-1.5 font-semibold">
              Каталог и заказы онлайн
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight text-balance">
              Восточный Базар
            </h2>
            <p className="text-sm text-white/90 mt-2 max-w-[34ch]">
              Быстрый поиск по названию и артикулу, проверка остатков на складе и отслеживание сборки в реальном времени.
            </p>
          </div>
        </div>

        {/* Right iOS 26 Glass Auth Form */}
        <div className="p-6 sm:p-10 flex flex-col justify-center bg-white/75 backdrop-blur-xl">
          <div className="flex items-center gap-3.5 mb-7">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#007aff] to-[#5ac8fa] text-white flex items-center justify-center shadow-[0_10px_24px_rgba(0,122,255,0.3)]">
              <Store className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-2xl sm:text-[26px] font-extrabold text-slate-900 leading-tight">
                Добро пожаловать
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">Выберите способ входа в магазин</p>
            </div>
          </div>

          <div className="relative flex gap-1 mb-6 bg-slate-500/12 p-1 rounded-full">
            <button
              type="button"
              id="visitorTab"
              onClick={() => setMode('visitor')}
              className={`relative flex-1 min-h-[44px] py-2.5 px-3 rounded-full font-semibold text-sm transition-colors cursor-pointer flex items-center justify-center gap-2 z-10 whitespace-nowrap ${
                mode === 'visitor' ? 'text-[#007aff]' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {mode === 'visitor' && (
                <motion.span
                  layoutId="login-mode-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 bg-white rounded-full shadow-[0_2px_10px_rgba(12,42,96,0.1)] -z-10"
                />
              )}
              <User className="w-4 h-4" aria-hidden="true" />
              <span>Посетитель</span>
            </button>

            <button
              type="button"
              id="adminTab"
              onClick={() => setMode('admin')}
              className={`relative flex-1 min-h-[44px] py-2.5 px-3 rounded-full font-semibold text-sm transition-colors cursor-pointer flex items-center justify-center gap-2 z-10 whitespace-nowrap ${
                mode === 'admin' ? 'text-[#007aff]' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {mode === 'admin' && (
                <motion.span
                  layoutId="login-mode-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 bg-white rounded-full shadow-[0_2px_10px_rgba(12,42,96,0.1)] -z-10"
                />
              )}
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>Админ</span>
            </button>
          </div>

          <AnimatePresence mode="wait">
            {mode === 'admin' && (
              <motion.form
                key="admin-form"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="flex flex-col gap-4 mb-4"
                id="adminLoginForm"
                onSubmit={handleSubmit}
              >
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="adminUsername" className="font-semibold text-sm text-slate-700">
                    Логин
                  </label>
                  <input
                    id="adminUsername"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="admin"
                    required
                    className="px-4 py-3 rounded-2xl border border-slate-300/80 bg-white/90 text-base focus:outline-none focus:border-[#007aff] focus:ring-4 focus:ring-[#007aff]/15 transition-all"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="adminPassword" className="font-semibold text-sm text-slate-700">
                    Пароль
                  </label>
                  <input
                    id="adminPassword"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••"
                    required
                    className="px-4 py-3 rounded-2xl border border-slate-300/80 bg-white/90 text-base focus:outline-none focus:border-[#007aff] focus:ring-4 focus:ring-[#007aff]/15 transition-all"
                  />
                </div>

                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.98 }}
                  className="w-full min-h-[48px] py-3 px-6 rounded-2xl font-bold text-[15px] bg-[#007aff] hover:bg-[#0062cc] text-white shadow-[0_8px_22px_rgba(0,122,255,0.34)] transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                  <span>Войти</span>
                </motion.button>
              </motion.form>
            )}
          </AnimatePresence>

          <motion.button
            type="button"
            id="visitorEnterBtn"
            whileTap={{ scale: 0.98 }}
            onClick={onLoginVisitor}
            className={`w-full min-h-[48px] py-3.5 px-6 rounded-2xl font-bold text-[15px] transition-colors cursor-pointer flex items-center justify-center gap-2 ${
              mode === 'visitor'
                ? 'bg-[#007aff] hover:bg-[#0062cc] text-white shadow-[0_8px_22px_rgba(0,122,255,0.34)]'
                : 'bg-white/90 border border-slate-300 text-slate-700 hover:border-[#007aff] hover:text-[#007aff]'
            }`}
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span>Войти как посетитель</span>
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
};
