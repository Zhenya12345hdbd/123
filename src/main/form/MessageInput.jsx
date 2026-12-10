import '../main.css';
import fileIcon from '../image/file.png';
import voice from '../image/voice.png';
import smile from '../image/smile.png';
import EmojiPicker, { Categories } from 'emoji-picker-react';
import { useState, useRef, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';

function MessageInput({
  onSend,
  onImageSelect,   // выбор файлов
  onImageSend,     // отправка файлов + текста
  onImageCancel,   // очистить все
  onRemoveSingleFile, // удалить один файл
  pendingFiles,
  isUploading,
  hide,
}) {

  const [showEmoji, setShowEmoji] = useState(false);
  const [width, setWidth] = useState(null);
  const [showAttachModal, setShowAttachModal] = useState(false);
  const textareaRef = useRef(null);
const photoInputRef = useRef(null);   // 1. Камера (Фото)
const videoInputRef = useRef(null);   // 2. Камера (Видео)
const galleryInputRef = useRef(null); // 3. Галерея (Фото + видео)
const fileInputRef = useRef(null);    // 4. Любой файл / документ

const handleAttachClick = () => {
  const isMobileOrApk = Capacitor.isNativePlatform() || window.innerWidth <= 768;
  if (isMobileOrApk) {
    setShowAttachModal(true);
  } else {
    fileInputRef.current?.click();
  }
};

const handleFilesChange = (e) => {
  onImageSelect?.(e);
  setShowAttachModal(false);
};
  const move_emoji = () =>{
    setShowEmoji(!showEmoji)
   
  }
  useEffect(() => {
    // Выполняется один раз после монтирования компонента
    setWidth(window.innerWidth);
  }, []);

  const onEmojiClick = (emojiData) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;

    // Вставляем эмодзи в позицию курсора
    textarea.value = text.slice(0, start) + emojiData.emoji + text.slice(end);
    
    // Возвращаем фокус и ставим курсор после эмодзи
    textarea.focus();
    textarea.setSelectionRange(start + emojiData.emoji.length, start + emojiData.emoji.length);
  }; 

  const handleSubmit = async (e) => {
    e.preventDefault();
    const textarea = e.target.querySelector('textarea');
    const text = textarea.value.trim();

    if (pendingFiles.length > 0) {
      await onImageSend(text);
      textarea.value = '';
      return;
    }

    if (text) {
      onSend(text);
      textarea.value = '';
    }
  };
  const sendCurrentMessage = async () => {
  const textarea = textareaRef.current;
  if (!textarea) return;

  const text = textarea.value.trim();
  setShowEmoji(false);

  if (pendingFiles.length > 0) {
    await onImageSend(text);
    textarea.value = '';
    return;
  }

  if (text) {
    onSend(text);
    textarea.value = '';
  }
};


  // Определяем превью для файла
  const renderPreview = (file, idx) => {
    const isImage = file.type && file.type.startsWith('image/');
    const isVideo = file.type && file.type.startsWith('video/');
    const isAudio = file.type && file.type.startsWith('audio/');

    return (
      <div key={idx} className="prev_img_div">
        {isImage ? (
          <img
            src={URL.createObjectURL(file)}
            alt={`preview-${idx}`}
            style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '6px' }}
          />
        ) : isVideo ? (
          <video
            src={URL.createObjectURL(file)}
            style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '6px' }}
            muted
          />
        ) : (
          <div style={{
            width: '60px',
            height: '60px',
            borderRadius: '6px',
            background: '#e0e0e0',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '10px',
            color: '#666',
            textAlign: 'center',
            padding: '4px',
            boxSizing: 'border-box',
            overflow: 'hidden',
          }}>
            <span style={{ fontSize: '22px' }}>
              {isAudio ? '🎵' : '📄'}
            </span>
            <span style={{
              maxWidth: '56px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}>
              {file.name}
            </span>
          </div>
        )}
        <button
          className="button_delete_one_image"
          onClick={() => onRemoveSingleFile(idx)}
        >
          ✕
        </button>
      </div>
    );
  };

  return (
    <div className="footer_input">
      {/* Превью выбранных файлов */}
      {pendingFiles.length > 0 && (
        <div className="previu_image">
          {pendingFiles.map((file, idx) => renderPreview(file, idx))}
        </div>
      )}

      <div className="footer_main">
        {/* accept убран — можно выбирать любые файлы */}
       <input
  ref={photoInputRef}
  type="file"
  accept="image/*"
  capture="environment"
  onChange={handleFilesChange}
  style={{ display: 'none' }}
/>

{/* 2. Камера — режим ВИДЕО */}
<input
  ref={videoInputRef}
  type="file"
  accept="video/*"
  capture="environment"
  onChange={handleFilesChange}
  style={{ display: 'none' }}
/>

{/* 3. Галерея (Фото и видео) */}
<input
  ref={galleryInputRef}
  type="file"
  multiple
  accept="image/*,video/*"
  onChange={handleFilesChange}
  style={{ display: 'none' }}
/>

{/* 4. Любые файлы */}
<input
  ref={fileInputRef}
  type="file"
  multiple
  onChange={handleFilesChange}
  style={{ display: 'none' }}
/>

<img
  src={fileIcon}
  onClick={handleAttachClick}
  className="footer_img pointer"
  style={{ cursor: 'pointer' }}
  alt="File"
/>

        <img src={voice} className="footer_img pointer" alt="Voice" />

        <form
  onSubmit={(e) => {
    e.preventDefault();
    sendCurrentMessage();
  }}
>
  <textarea
    ref={textareaRef}
    className="main_form"
    placeholder={
      isUploading
        ? 'Загрузка файлов...'
        : pendingFiles.length > 0
          ? `Нажмите Enter для отправки ${pendingFiles.length} ${
              pendingFiles.length === 1 ? 'файла' : 'файлов'
            } и текста...`
          : 'Напиши сообщение...'
    }
    onKeyDown={(e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendCurrentMessage();
      }
    }}
  ></textarea>
</form>

<img src={smile} onClick={move_emoji} className="smile pointer" alt="Smile" />
{showEmoji && (
  <div className={`emoji_table ${showEmoji ? 'open' : ''}`}>
    <EmojiPicker
      className="my-picker"
      previewConfig={{ showPreview: false }}
      searchDisabled={true}
      onEmojiClick={onEmojiClick}
      theme="dark"
      categories={[Categories.SMILEYS_PEOPLE]}
      height={80}
      width={width}
    />
  </div>
)}

<button
  type="button"
  onClick={sendCurrentMessage}
  disabled={isUploading}
  style={{
    background: 'gray',
    border: 'none',
    borderRadius: '50%',
    width: '36px',
    height: '36px',
    color: '#fff',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    fontSize: '16px',
  }}
  title="Отправить"
>
  ➤
</button>

            {showAttachModal && (
  <div className="modal-overlay-input" onClick={() => setShowAttachModal(false)}>
    <div
      className="forward-modal-input"
      onClick={(e) => e.stopPropagation()}
      style={{ maxWidth: '320px', textAlign: 'center' }}
    >
      <div className="forward-header">
        <h3>Прикрепить</h3>
      </div>

      <div className="photo_video_file">
  <button
    className="button_input"
    type="button"
    onClick={() => photoInputRef.current?.click()}
  >
    Фото
  </button>

  <button
    className="button_input"
    type="button"
    onClick={() => videoInputRef.current?.click()}
  >
    Видео
  </button>

  <button
    className="button_input"
    type="button"
    onClick={() => galleryInputRef.current?.click()}
  >
    Галерея
  </button>

  <button
    className="button_input"
    type="button"
    onClick={() => fileInputRef.current?.click()}
  >
    Файл
  </button>
</div>
    </div>
  </div>
)}
      </div>
    </div>
  );
}

export default MessageInput;
