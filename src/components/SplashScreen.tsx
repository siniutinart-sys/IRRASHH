import React, { useEffect, useState } from 'react';
import { Store } from 'lucide-react';

interface SplashScreenProps {
  ready: boolean;
}

const LOADING_TEXTS = ['Загрузка товаров', 'Подключение', 'Почти готово'];

export const SplashScreen: React.FC<SplashScreenProps> = ({ ready }) => {
  const [progress, setProgress] = useState(20);
  const [dismissed, setDismissed] = useState(false);
  const [removed, setRemoved] = useState(false);
  const [minElapsed, setMinElapsed] = useState(false);

  useEffect(() => {
    const minTimer = window.setTimeout(() => setMinElapsed(true), 700);
    const maxTimer = window.setTimeout(() => {
      setProgress(100);
      setDismissed(true);
    }, 4500);
    return () => {
      window.clearTimeout(minTimer);
      window.clearTimeout(maxTimer);
    };
  }, []);

  useEffect(() => {
    if (dismissed) return;
    const interval = window.setInterval(() => {
      setProgress((prev) => (prev >= 90 ? prev : Math.min(90, prev + 10)));
    }, 70);
    return () => window.clearInterval(interval);
  }, [dismissed]);

  useEffect(() => {
    if (ready && minElapsed) {
      setProgress(100);
      const timer = window.setTimeout(() => setDismissed(true), 120);
      return () => window.clearTimeout(timer);
    }
  }, [ready, minElapsed]);

  useEffect(() => {
    if (!dismissed) return;
    const removeTimer = window.setTimeout(() => setRemoved(true), 520);
    return () => window.clearTimeout(removeTimer);
  }, [dismissed]);

  if (removed) return null;

  const textIndex = Math.min(Math.floor(progress / 34), LOADING_TEXTS.length - 1);

  return (
    <div id="splashScreen" className={`splash-screen ${dismissed ? 'splash-hidden' : ''}`}>
      <div className="splash-bubble" />
      <div className="splash-bubble" />
      <div className="splash-bubble" />
      <div className="splash-bubble" />
      <div className="splash-content">
        <div className="splash-logo">
          <Store className="w-8 h-8" aria-hidden="true" />
        </div>
        <div className="splash-title">Восточный Базар</div>
        <div className="splash-progress">
          <div className="splash-progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <div className="splash-loading-text">{LOADING_TEXTS[textIndex]}...</div>
      </div>
    </div>
  );
};
