import React, { useState, useRef } from 'react';
import userPlaceholder from '../image/photo_user.avif';
import { API, USE_MOCK } from '../../config';
import '../main.css';

function UserProfileModal({ user, onClose, onUserUpdated,handleDeleteAccount }) {
  const [isEditing, setIsEditing] = useState(false);
  const [firstName, setFirstName] = useState(user?.first_name || '');
  const [lastName, setLastName] = useState(user?.last_name || '');
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [avatarFile, setAvatarFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const fileInputRef = useRef(null);

  if (!user) return null;

  const formatRegistrationDate = (dateStr) => {
    if (!dateStr) return 'Не указана';
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return dateStr;

    return date.toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const resetPasswordFields = () => {
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim()) {
      setError('Введите имя и фамилию');
      return;
    }

    // Проверка паролей на клиенте, если пользователь начал их заполнять
    if (newPassword || confirmPassword || oldPassword) {
      if (!oldPassword) {
        setError('Введите текущий пароль');
        return;
      }
      if (newPassword.length < 6) {
        setError('Новый пароль должен быть не короче 6 символов');
        return;
      }
      if (newPassword !== confirmPassword) {
        setError('Новые пароли не совпадают');
        return;
      }
    }

    setIsSaving(true);
    setError('');

    try {
      if (USE_MOCK) {
        await new Promise((r) => setTimeout(r, 200));
        onUserUpdated?.({
          ...user,
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          avatar_path: previewUrl || user.avatar_path,
        });
        resetPasswordFields();
        setIsEditing(false);
        return;
      }

      const formData = new FormData();
      formData.append('first_name', firstName.trim());
      formData.append('last_name', lastName.trim());
      if (avatarFile) {
        formData.append('avatar', avatarFile);
      }
      if (newPassword) {
        formData.append('old_password', oldPassword);
        formData.append('new_password', newPassword);
      }

      const res = await fetch(`${API.base}/update_profile.php`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Не удалось обновить профиль');
      }

      onUserUpdated?.({
        ...user,
        first_name: data.first_name,
        last_name: data.last_name,
        avatar_path: data.avatar_path,
      });

      resetPasswordFields();
      setIsEditing(false);
      setAvatarFile(null);
      if (newPassword) {
        alert('Профиль и пароль успешно обновлены!');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setFirstName(user.first_name || '');
    setLastName(user.last_name || '');
    setAvatarFile(null);
    setPreviewUrl(null);
    resetPasswordFields();
    setError('');
  };

  const inputStyle = {
    padding: '10px',
    borderRadius: '8px',
    border: '1px solid #444',
    background: '#1e1e1e',
    color: '#fff',
    fontSize: '14px',
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="forward-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '380px', textAlign: 'center' }}
      >
        <div className="forward-header">
          <h3>{isEditing ? 'Редактирование профиля' : 'Мой профиль'}</h3>
          <button type="button" onClick={onClose} className="close-btn">
            ✕
          </button>
        </div>

        <form
          onSubmit={handleSave}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '14px',
            padding: '16px 0 8px',
          }}
        >
          {/* Фото пользователя */}
          <div>
            <img
              src={previewUrl || user.avatar_path || userPlaceholder}
              alt="Аватар"
              onClick={() => isEditing && fileInputRef.current?.click()}
              style={{
                width: '100px',
                height: '100px',
                objectFit: 'cover',
                borderRadius: '50%',
                cursor: isEditing ? 'pointer' : 'default',
                border: isEditing ? '2px dashed #4ea4f6' : '2px solid transparent',
              }}
              title={isEditing ? 'Нажмите, чтобы выбрать новое фото' : ''}
            />

            {isEditing && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    display: 'block',
                    margin: '6px auto 0',
                    background: 'transparent',
                    border: 'none',
                    color: '#4ea4f6',
                    fontSize: '12px',
                    cursor: 'pointer',
                  }}
                >
                  Изменить фото
                </button>
              </>
            )}
          </div>

          {isEditing ? (
            /* === РЕЖИМ РЕДАКТИРОВАНИЯ === */
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <input
                type="text"
                placeholder="Имя"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                style={inputStyle}
              />
              <input
                type="text"
                placeholder="Фамилия"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                style={inputStyle}
              />

              <div
                style={{
                  borderTop: '1px solid #333',
                  marginTop: '4px',
                  paddingTop: '10px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  textAlign: 'left',
                }}
              >
                <span style={{ fontSize: '12px', color: '#888' }}>
                  Смена пароля (оставьте пустым, если не меняете)
                </span>
                <input
                  type="password"
                  placeholder="Текущий пароль"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  style={inputStyle}
                />
                <input
                  type="password"
                  placeholder="Новый пароль (от 6 символов)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  style={inputStyle}
                />
                <input
                  type="password"
                  placeholder="Повторите новый пароль"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                                    style={inputStyle}
                />
              </div>

              {error && <p style={{ color: '#ff4d4f', fontSize: '12px', margin: 0 }}>{error}</p>}

              <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  disabled={isSaving}
                  style={{
                    flex: 1,
                    padding: '10px',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#555',
                    color: '#fff',
                    cursor: 'pointer',
                  }}
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  style={{
                    flex: 1,
                    padding: '10px',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#4ea4f6',
                    color: '#fff',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                  }}
                >
                  {isSaving ? 'Сохранение...' : 'Сохранить'}
                </button>
              </div>
            </div>
          ) : (
            <>
              <div>
                <h2 style={{ margin: '0 0 6px 0', fontSize: '20px', color: '#fff' }}>
                  {user.first_name} {user.last_name}
                </h2>
                <p style={{ margin: 0, fontSize: '13px', color: '#888' }}>
                  Дата регистрации: {formatRegistrationDate(user.created_at)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsEditing(true)}
                style={{
                  marginTop: '6px',
                  width: '100%',
                  padding: '10px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#333',
                  color: '#fff',
                  cursor: 'pointer',
                  fontSize: '14px',
                }}
              >
                Редактировать профиль
              </button>
              <button onClick={handleDeleteAccount} className="button_delete_account">
              Удалить аккаунт
            </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
}

export default UserProfileModal;

              