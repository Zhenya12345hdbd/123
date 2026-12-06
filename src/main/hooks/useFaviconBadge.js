import { useEffect } from 'react';

export function useFaviconBadge(count) {
  useEffect(() => {
    let link = document.querySelector("link[rel*='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }

    if (!link.dataset.originalHref && link.href) {
      link.dataset.originalHref = link.href;
    }

    if (!count || count <= 0) {
      if (link.dataset.originalHref) {
        link.href = link.dataset.originalHref;
      }
      return;
    }

    const drawBadge = (baseImg) => {
      const size = 64;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');

      if (baseImg) {
        ctx.drawImage(baseImg, 0, 0, size, size);
      } else {
        // Если картинки нет — рисуем синий фон иконки
        ctx.fillStyle = '#4ea4f6';
        ctx.beginPath();
        ctx.arc(32, 32, 30, 0, 2 * Math.PI);
        ctx.fill();
      }

      // Красный кружок с цифрой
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

      link.type = 'image/png';
      link.href = canvas.toDataURL('image/png');
    };

    if (link.dataset.originalHref) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => drawBadge(img);
      img.onerror = () => drawBadge(null); // если favicon.ico нет — всё равно рисуем бейдж!
      img.src = link.dataset.originalHref;
    } else {
      drawBadge(null);
    }
  }, [count]);
}
