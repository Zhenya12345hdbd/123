import { useEffect } from 'react';

export function useFaviconBadge(count) {
  useEffect(() => {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    // 1. Всегда рисуем синий фон иконки (даже когда непрочитанных 0)
    ctx.fillStyle = '#4ea4f6';
    ctx.beginPath();
    ctx.arc(32, 32, 30, 0, 2 * Math.PI);
    ctx.fill();

    // 2. Если есть непрочитанные — добавляем красный кружок с цифрой
    if (count && count > 0) {
      const radius = 22;
      const x = size - radius;
      const y = size - radius;

      ctx.beginPath();
      ctx.arc(x, y, radius, 0, 2 * Math.PI);
      ctx.fillStyle = '#e74c3c';
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(count > 99 ? '99' : String(count), x, y + 2);
    }

    let link = document.querySelector("link[rel*='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.type = 'image/png';
    link.href = canvas.toDataURL('image/png');
  }, [count]);
}
