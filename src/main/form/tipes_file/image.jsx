import React from 'react';
import { API } from '../../../config'; // проверьте путь до config.js

function Image({ onImageClick, path, idx, onLoad }) {
  const rawPath = typeof path === 'string' ? path : path.path;
  
  const imgSrc =
    rawPath?.startsWith('http') || rawPath?.startsWith('blob:')
      ? rawPath
      : `${API.base}${rawPath}`;

  return (
    <img
      className="img_in_message_much"
      src={imgSrc}
      alt={`image-${idx}`}
      onClick={() => onImageClick(path)}
      onLoad={() => onLoad?.()}
    />
  );
}

export default Image;
