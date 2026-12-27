import React from 'react';
import ImageGrid from './image_block';
import { useLongPress } from '../hooks/useLongPress';
import userPlaceholder from '../image/photo_user.avif';

function MessageItem({
  msg,
  isMyMessage,
  isSystem,
  hasMedia,
  hasText,
  onMediaClick,
  isSelectionMode,
  isSelected,
  onToggleSelect,
}) {

  const longPressProps = useLongPress(
    () => {
      if (!isSystem) onToggleSelect?.(msg.id);
    },
    () => {
      if (isSelectionMode && !isSystem) onToggleSelect?.(msg.id);
    },
    { delay: 500 }
  );

  const URL_REGEX = /(https?:\/\/[^\s<]+|www\.[^\s<]+)/gi;

function renderMessageWithLinks(text) {
  if (!text) return null;

  const parts = String(text).split(URL_REGEX);

  return parts.map((part, index) => {
    if (part.match(URL_REGEX)) {
      const href = part.startsWith('http://') || part.startsWith('https://')
        ? part
        : `https://${part}`;

      return (
        <a
          key={index}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="chat-link"
          onClick={(e) => {
            e.stopPropagation(); // чтобы клик по ссылке не выделял само сообщение
            if (window.Capacitor?.isNativePlatform()) {
              e.preventDefault();
              window.open(href, '_system');
            }
          }}
        >
          {part}
        </a>
      );
    }

    return part;
  });
}

  return (
    <div
      {...longPressProps}
      className={`message_select_row ${isSelected ? 'message_selected' : ''}`}
      onContextMenu={(e) => e.preventDefault()}
      style={{
        userSelect: 'none',
        cursor: isSelectionMode ? 'pointer' : 'default',
      }}
    >
      {/* Чекбокс слева при активном режиме выделения */}
      {isSelectionMode && !isSystem && (
        <input
          type="checkbox"
          className="checkbox"
          checked={isSelected}
          readOnly
        />
      )}

      {/* Основной блок сообщения */}
      <div
        className={`${isSystem ? 'system_message' : 'message'} ${
          isMyMessage ? 'message-right' : 'message-left'
        }`}
        style={{ flex: 1 }}
      >
        {!isMyMessage && !isSystem && (
          <img src={msg.avatar_path || userPlaceholder} alt="User" className="photo_user" />
        )}

        <div
          className={`message_user ${
            isMyMessage ? 'message_user_right' : 'message_user_left'
          }`}
        >
          <div className={`user_date ${isMyMessage ? 'user_date_right' : 'user_date_left'}`}>
            {!isSystem && (
              <div>
                <h2 className="name_user">{msg.username || 'Пользователь'}</h2>
                <h4>{msg.time || '00:00'}</h4>
              </div>
            )}
          </div>

          <div className="text_with_arrow">
  {Array.isArray(msg.forwarded_messages) && msg.forwarded_messages.length > 0 ? (
    /* Пересланные сообщения (1 или несколько) */
    msg.forwarded_messages.map((item, idx) => {
      const itemHasMedia = Array.isArray(item.file_paths) && item.file_paths.length > 0;
      const itemHasText = item.text && item.text.trim() !== '';

      return (
        <div className={`${isMyMessage ? 'forward_message_style_right' : 'forward_message_style_left'}`} key={item.id || idx}>
          <div className={`forvated_message ${isMyMessage ? 'margin_right' : 'margin_left'}`}>
            <div>
              <h2 className="name_user">
                {item.forwarded_first_name} {item.forwarded_last_name}
              </h2>
              <h4 className="time">{item.forwarded_time}</h4>
            </div>
          </div>

          <div className={`flex_row ${isMyMessage ? 'margin_right' : 'margin_left'}`}>
            {itemHasMedia && <ImageGrid media={item.file_paths} onMediaClick={onMediaClick} />}

            {itemHasText && (
              <p className={`text_message ${isMyMessage ? 'align_self_right' : 'align_self_left'} }`}>
                {item.text}
              </p>
            )}
          </div>
        </div>
      );
    })
  ) : (
    /* Обычное сообщение */
    <div className={`flex_row ${isMyMessage ? '' : 'margin_left'}`}>
      {hasMedia && <ImageGrid media={msg.file_paths} onMediaClick={onMediaClick} />}

      {hasText && (
        <p className={`text_message ${isMyMessage ? 'margin_right' : ''}`}>{renderMessageWithLinks(msg.text)}</p>
      )}
    </div>
  )}

  {/* Галочки прочтения */}
  {isMyMessage && (
    <div className="message_arrow arrow-4">
      <span
        className={`arrow-4-right ${
          msg.is_read === 1 ? 'arrow-4-right_change_color' : ''
        }`}
      ></span>
      <span
        className={`arrow-4-right arrow-4-right_second ${
          msg.is_read === 1 ? 'arrow-4-right_change_color' : ''
        }`}
      ></span>
    </div>
  )}
</div>

        </div>

        {isMyMessage && (
          <img
            src={msg.avatar_path || userPlaceholder}
            className="photo_user photo-self"
            alt="Me"
          />
        )}
      </div>
    </div>
  );
}

export default MessageItem;
