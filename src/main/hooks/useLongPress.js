import { useRef } from 'react';

export function useLongPress(onLongPress, onClick, { delay = 500 } = {}) {
  const timerRef = useRef(null);
  const isLongPress = useRef(false);

  const start = (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    isLongPress.current = false;
    timerRef.current = setTimeout(() => {
      isLongPress.current = true;
      onLongPress?.(e);
    }, delay);
  };

  const clear = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleClick = (e) => {
    if (isLongPress.current) {
      isLongPress.current = false;
      e.stopPropagation();
      return;
    }
    onClick?.(e);
  };

  return {
    onPointerDown: start,
    onPointerUp: clear,
    onPointerLeave: clear,
    onClick: handleClick,
  };
}
