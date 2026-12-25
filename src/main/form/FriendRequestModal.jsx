import React from 'react';
import userPlaceholder from '../image/photo_user.avif';
import '../main.css';

function FriendRequestModal({ request, onClose, onAction }) {
  if (!request) return null;

  const senderName = request.sender_name || 'Пользователь';
  const senderAvatar = request.sender_avatar || userPlaceholder;

  const handleAction = (action) => {
    onAction(request.request_id, action);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="forward-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '340px', textAlign: 'center' }}
      >
        <div className="forward-header">
          <h3>Заявка в друзья</h3>
          <button onClick={onClose} className="close-btn">✕</button>
        </div>

        <div style={{ padding: '20px 10px' }}>
          <img
            src={senderAvatar}
            alt={senderName}
            style={{
              width: '76px',
              height: '76px',
              borderRadius: '50%',
              objectFit: 'cover',
              marginBottom: '12px',
            }}
          />
          <p style={{ margin: '0 0 6px', fontSize: '17px', fontWeight: '600' }}>
            {senderName}
          </p>
          <p style={{ margin: 0, fontSize: '14px', color: '#888' }}>
            хочет добавить вас в друзья
          </p>
        </div>

        <div className="request-actions" style={{ justifyContent: 'center', gap: '12px', marginTop: '10px' }}>
          <button
            onClick={() => handleAction('accept')}
            className="btn-accept"
            style={{ flex: 1, padding: '10px' }}
          >
            ✓ Принять
          </button>
          <button
            onClick={() => handleAction('reject')}
            className="btn-reject"
            style={{ flex: 1, padding: '10px' }}
          >
            ✕ Отклонить
          </button>
        </div>
      </div>
    </div>
  );
}

export default FriendRequestModal;
