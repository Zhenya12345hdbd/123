// hooks/useSwipe.js
import { useRef } from 'react';

export function useSwipe({ onSwipeRight, onSwipeLeft, threshold = 60, edgeZone = 40 }) {
  const startX = useRef(0);
  const startY = useRef(0);
  const isTracking = useRef(false);

  const onTouchStart = (e) => {
    const touch = e.touches[0];            // ← сначала объявили
    startX.current = touch.clientX;        // ← потом используем
    startY.current = touch.clientY;
    isTracking.current = startX.current <= edgeZone;
  };

  const onTouchEnd = (e) => {
    if (!isTracking.current) return;
    isTracking.current = false;

    const touch = e.changedTouches[0];     // ← в onTouchEnd свой touch
    const deltaX = touch.clientX - startX.current;
    const deltaY = Math.abs(touch.clientY - startY.current);
    console.log('touch start X:', touch.clientX);

    if (deltaY > Math.abs(deltaX)) return; // вертикальный скролл — не свайп

    if (deltaX > threshold && onSwipeRight) onSwipeRight();
    if (deltaX < -threshold && onSwipeLeft) onSwipeLeft();
  };

  return { onTouchStart, onTouchEnd };
}
