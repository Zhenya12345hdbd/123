import { useRef } from 'react';

export function useLongPress(onLongPress, onClick, { delay = 500 } = {}) {
  const timerRef = useRef(null);
  const isLongPress = useRef(false);
  const startPos = useRef({ x: 0, y: 0 });

  const clear = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const start = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    isLongPress.current = false;
    startPos.current = { x: e.clientX, y: e.clientY };

    clear();
    timerRef.current = setTimeout(() => {
      isLongPress.current = true;
      timerRef.current = null;
      // Лёгкая вибрация на телефоне при срабатывании долгого нажатия (если поддерживается)
      if (navigator.vibrate) {
        navigator.vibrate(30);
      }
      onLongPress?.(e);
    }, delay);
  };

  // Если палец сдвинулся больше чем на 10px (пользователь скроллит чат) — отменяем удержание
  const move = (e) => {
    if (!timerRef.current) return;
    const dx = Math.abs(e.clientX - startPos.current.x);
    const dy = Math.abs(e.clientY - startPos.current.y);
    if (dx > 10 || dy > 10) {
      clear();
    }
  };

  const end = () => {
    clear();
  };

  const handleClick = (e) => {
    // Блокируем клик, который браузер генерирует при отпускании пальца после долгого удержания
    if (isLongPress.current) {
      isLongPress.current = false;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    onClick?.(e);
  };

  return {
    onPointerDown: start,
    onPointerMove: move,
    onPointerUp: end,
    onPointerCancel: end,
    onPointerLeave: end,
    onClick: handleClick,
  };
}
