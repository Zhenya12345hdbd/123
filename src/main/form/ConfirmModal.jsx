import React from 'react';
import '../main.css';

function ConfirmModal({
  isOpen,
  title = 'Подтверждение',
  message,
  confirmText = 'Удалить',
  cancelText = 'Отмена',
  confirmColor = '#e74c3c',
  onConfirm,
  onClose,
}) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="forward-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '340px', textAlign: 'center' }}
      >
        <div className="forward-header">
          <h3>{title}</h3>
          <button type="button" onClick={onClose} className="close-btn">
            ✕
          </button>
        </div>

        <p
          style={{
            color: '#ddd',
            fontSize: '14px',
            width: '100%',
            lineHeight: '1.4',
            marginBottom: '20px',
            whiteSpace: 'pre-line',
          }}
        >
          {message}
        </p>

        <div style={{ display: 'flex', gap: '10px' }}>
          {cancelText && (
            <button
              type="button"
              onClick={onClose}
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: '8px',
                border: 'none',
                background: '#555',
                color: '#fff',
                cursor: 'pointer',
                fontSize: '14px',
              }}
            >
              {cancelText}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onConfirm?.();
              onClose();
            }}
            style={{
              flex: 1,
              padding: '10px',
              borderRadius: '8px',
              border: 'none',
              background: confirmColor,
              color: '#fff',
              fontWeight: 'bold',
              cursor: 'pointer',
              fontSize: '14px',
            }}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmModal;
