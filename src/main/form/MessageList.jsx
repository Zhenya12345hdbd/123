import React, { useState, useRef, useLayoutEffect } from 'react';
import '../main.css';
import MessageItem from './MessageItem';
import MessageContextMenu from './MessageContextMenu';

function MessageList({
  messages,
  currentUser,
  chatRef,
  isConnected,
  hasMore,
  isLoadingMore,
  onLoadOlder,
  onForwardMessage,
  onDeleteMessage,
  selectedIds = [],
  onToggleSelect,
}) {
  const [zoomedMedia, setZoomedMedia] = useState(null);
  const [contextMenu, setContextMenu] = useState(null);

  const prevHeightRef = useRef(0);
  const prevFirstIdRef = useRef(null);
  const prevLastIdRef = useRef(null);
  const prevCountRef = useRef(0);
  const firstRunRef = useRef(true);

  const isSelectionMode = selectedIds.length > 0;

  const handleMediaClick = (item) => {
    if (isSelectionMode) return;
    setZoomedMedia(item);
  };

  useLayoutEffect(() => {
    const el = chatRef.current;
    if (!el) return;
    const firstId = messages[0]?.id ?? null;
    if (
      prevFirstIdRef.current !== null &&
      firstId !== null &&
      firstId !== prevFirstIdRef.current &&
      prevHeightRef.current > 0 &&
      Number(firstId) < Number(prevFirstIdRef.current)
    ) {
      const delta = el.scrollHeight - prevHeightRef.current;
      if (delta > 0) el.scrollTop += delta;
    }
    prevFirstIdRef.current = firstId;
    prevHeightRef.current = el.scrollHeight;
  }, [messages, chatRef]);

  useLayoutEffect(() => {
    const el = chatRef.current;
    if (!el) return;
    const lastId = messages[messages.length - 1]?.id ?? null;
    const count = messages.length;
    if (firstRunRef.current && count > 0) {
      el.scrollTop = el.scrollHeight;
      firstRunRef.current = false;
    } else if (
      prevLastIdRef.current !== null &&
      lastId !== null &&
      Number(lastId) > Number(prevLastIdRef.current) &&
      count > prevCountRef.current
    ) {
      el.scrollTop = el.scrollHeight;
    }
    prevLastIdRef.current = lastId;
    prevCountRef.current = count;
  }, [messages, chatRef]);

  useLayoutEffect(() => {
    if (messages.length === 0) {
      firstRunRef.current = true;
      prevFirstIdRef.current = null;
      prevLastIdRef.current = null;
      prevHeightRef.current = 0;
      prevCountRef.current = 0;
    }
  }, [messages.length]);

  const handleScroll = () => {
    const el = chatRef.current;
    if (!el) return;
    if (el.scrollTop < 60 && hasMore && !isLoadingMore) {
      onLoadOlder?.();
    }
  };

  if (!currentUser) return null;

  return (
    <>
      <div ref={chatRef} className="message_area" onScroll={handleScroll}>
        <div className="messages">
          {isLoadingMore && (
            <div style={{ textAlign: 'center', color: '#888', padding: '8px' }}>
              Загрузка истории...
            </div>
          )}
          {!hasMore && messages.length > 0 && (
            <div style={{ textAlign: 'center', color: '#aaa', padding: '8px', fontSize: 12 }}>
              Начало переписки
            </div>
          )}

          {messages.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#888', marginTop: '20px' }}>
              {isConnected ? 'Начните чат!' : 'Подключение...'}
            </div>
          ) : (
            messages.map((msg) => {
              const isMyMessage = String(msg.from) === String(currentUser.id);
              const isSystem = msg.type === 'system';
              const hasMedia =
                msg.type === 'file_batch_with_text' &&
                Array.isArray(msg.file_paths) &&
                msg.file_paths.length > 0;
              const hasText = msg.text && msg.text.trim() !== '';
              const isSelected = selectedIds.includes(msg.id);

              return (
                <div
                  key={msg.id}
                  className={`message_select_row ${isSelected ? 'message_selected' : ''}`}
                  onClick={() => {
                    if (isSelectionMode && !isSystem) {
                      onToggleSelect?.(msg.id);
                    }
                  }}
                >
                  {isSelectionMode && !isSystem && (
                    <input type="checkbox" className="checkbox" checked={isSelected} readOnly />
                  )}

                  {/* 1. Исправлена закрывающая скобка тега */}
                  <div style={{ flex: 1, pointerEvents: isSelectionMode ? 'none' : 'auto' }}>
                    <MessageItem
                      msg={msg}
                      isMyMessage={isMyMessage}
                      isSystem={isSystem}
                      hasMedia={hasMedia}
                      hasText={hasText}
                      onMediaClick={handleMediaClick}
                      onContextMenu={(msg, x, y, isMy) => {
                        if (!isSelectionMode && !isSystem) {
                          setContextMenu({ msg, x, y, isMy });
                        }
                      }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 2. Добавлен пропс onSelect */}
     {contextMenu && (
  <MessageContextMenu
    x={contextMenu.x}
    y={contextMenu.y}
    onClose={() => setContextMenu(null)}
    onSelect={() => onToggleSelect?.(contextMenu.msg.id)}
    onForward={() => onForwardMessage(contextMenu.msg)}
    onDelete={() => onDeleteMessage(contextMenu.msg.id)}
  />
)}

      {zoomedMedia && (
        <div className="zoom" onClick={() => setZoomedMedia(null)}>
          {zoomedMedia.type === 'videos' ? (
            <video
              className="zoomed_video"
              src={zoomedMedia.path}
              controls
              autoPlay
              onClick={(e) => e.stopPropagation()}
            />
          ) : zoomedMedia.type === 'audio' ? (
            <div className="zoomed_audio" onClick={(e) => e.stopPropagation()}>
              <p>{zoomedMedia.name || 'Аудио'}</p>
              <audio src={zoomedMedia.path} controls autoPlay />
            </div>
          ) : zoomedMedia.type === 'images' ? (
            <img
              className="zoomed_img"
              src={zoomedMedia.path}
              alt="Zoomed"
              onClick={(e) => e.stopPropagation()}
            />
          ) : zoomedMedia.type === 'files' ? (
            <div className="zoomed_file" onClick={(e) => e.stopPropagation()}>
              <p>{zoomedMedia.name || 'Файл'}</p>
              <a href={zoomedMedia.path} download className="btn_download">
                Скачать
              </a>
            </div>
          ) : null}
        </div>
      )}
    </>
  );
}

export default MessageList;
