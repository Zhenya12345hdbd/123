// hooks/useSwipe.js
import { useRef, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';

export function useSwipe({ onSwipeRight, onSwipeLeft, threshold = 50, edgeZone = 90 }) {
  const startX = useRef(0);
  const startY = useRef(0);
  const isTracking = useRef(false);

  // 1. Для Android APK: слушаем нативный GestureDetector из MainActivity.java
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const handleNativeSwipe = (e) => {
      if (e.detail === 'right' && onSwipeRight) onSwipeRight();
      if (e.detail === 'left' && onSwipeLeft) onSwipeLeft();
    };

    window.addEventListener('nativeSwipe', handleNativeSwipe);
    return () => window.removeEventListener('nativeSwipe', handleNativeSwipe);
  }, [onSwipeRight, onSwipeLeft]);

  // 2. Для веб-браузера (или пока не вышло обновление APK с новым MainActivity.java)
  const onTouchStart = (e) => {
    if (e.touches.length !== 1) return;
    const touch = e.touches[0];
    startX.current = touch.clientX;
    startY.current = touch.clientY;
    isTracking.current = true;
  };

  const onTouchEnd = (e) => {
    if (!isTracking.current) return;
    isTracking.current = false;

    const touch = e.changedTouches[0];
    const deltaX = touch.clientX - startX.current;
    const deltaY = Math.abs(touch.clientY - startY.current);

    if (deltaY > Math.abs(deltaX) * 0.8) return;

    if (deltaX > threshold && startX.current <= edgeZone && onSwipeRight) {
      onSwipeRight();
    } else if (deltaX < -threshold && onSwipeLeft) {
      onSwipeLeft();
    }
  };

  return { onTouchStart, onTouchEnd };
}
