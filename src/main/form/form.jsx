import React, { useState, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import './form.css';
import '../main.css';
import { API, USE_MOCK } from '../../config';
import { request } from '../api/request';

const LoginForm = ({ onAuthSuccess }) => {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    password: '',
  });
  const [selectedFile, setSelectedFile] = useState(null);
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mode, setMode] = useState('login');
  const [captcha, setCaptcha] = useState('');
  const [captchaKey, setCaptchaKey] = useState(Date.now());

  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const toggleMode = () => {
    setMode((prev) => (prev === 'register' ? 'login' : 'register'));
    setError('');
    setFormData({ firstName: '', lastName: '', password: '' });
    setSelectedFile(null);
    setShowAvatarModal(false);
    setCaptcha('');
    setCaptchaKey(Date.now());
  };

  const handleAvatarButtonClick = () => {
    const isMobileOrApk = Capacitor.isNativePlatform() || window.innerWidth <= 768;
    if (isMobileOrApk) {
      setShowAvatarModal(true);
    } else {
      galleryInputRef.current?.click();
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        setError('Пожалуйста, выберите изображение (JPG, PNG и т.д.)');
        e.target.value = '';
        return;
      }
      setSelectedFile(file);
      setShowAvatarModal(false);
      if (error) setError('');
    }
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');

    // --- РЕГИСТРАЦИЯ ---
    if (mode === 'register') {
      if (!formData.firstName.trim() || !formData.lastName.trim() || !formData.password.trim()) {
        setError('Заполните имя, фамилию и пароль.');
        setIsSubmitting(false);
        return;
      }

      if (!selectedFile) {
        setError('Пожалуйста, загрузите аватар.');
        setIsSubmitting(false);
        return;
      }

      if (!USE_MOCK && !captcha.trim()) {
        setError('Введите код с картинки.');
        setIsSubmitting(false);
        return;
      }

      const formDataObj = new FormData();
      formDataObj.append('firstName', formData.firstName);
      formDataObj.append('lastName', formData.lastName);
      formDataObj.append('password', formData.password);
      formDataObj.append('avatar', selectedFile);
      if (!USE_MOCK) formDataObj.append('captcha', captcha.trim());

      try {
        const result = await request(API.register, {
          method: 'POST',
          body: formDataObj,
        });

        if (result.success) {
          localStorage.setItem('chat_token', result.token || '');

          onAuthSuccess({
            id: result.id,
            first_name: result.first_name || formData.firstName,
            last_name: result.last_name || formData.lastName,
            avatar_path: result.avatar_path,
            username: `${result.first_name || formData.firstName} ${result.last_name || formData.lastName}`,
          });
        } else {
          throw new Error(result.error || 'Ошибка регистрации');
        }
      } catch (err) {
        setError(err.message);
        setCaptchaKey(Date.now());
        setCaptcha('');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // --- ВХОД ---
    const fullName = `${formData.firstName} ${formData.lastName}`.trim();
    if (!fullName || !formData.password.trim()) {
      setError('Введите имя/фамилию и пароль.');
      setIsSubmitting(false);
      return;
    }

    const payload = {
      username: fullName,
      password: formData.password,
    };

    try {
      const result = await request(API.login, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (result.success) {
        localStorage.setItem('chat_token', result.token || '');

        onAuthSuccess({
          id: result.id,
          first_name: result.first_name,
          last_name: result.last_name,
          avatar_path: result.avatar_path,
          username: `${result.first_name} ${result.last_name}`,
        });
      } else {
        throw new Error(result.error || 'Неверный логин или пароль');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };
  return (
    <>
    <div className='regis_form'>
        <form onSubmit={handleSubmit} className="login-form">
        <h2 className="text_regist">{mode === 'register' ? 'Регистрация' : 'Вход'}</h2>

        {error && <p className="error-message">{error}</p>}

        <div className="input-group">
          <label>{mode === 'register' ? 'Имя' : 'Имя'}</label>
          <input
            type="text"
            className="form_for_input"
            id="firstName"
            name="firstName"
            value={formData.firstName}
            onChange={handleChange}
            placeholder="Введите имя"
            required
          />
        </div>

        <div className="input-group">
          <label>{mode === 'register' ? 'Фамилия' : 'Фамилия'}</label>
          <input
            type="text"
            className="form_for_input"
            id="lastName"
            name="lastName"
            value={formData.lastName}
            onChange={handleChange}
            placeholder="Введите фамилию"
            required
          />
        </div>

        <div className="input-group">
          <label>Пароль</label>
          <input
            type={mode === 'register' ? 'text' : 'password'}
            id="password"
            className="form_for_input"
            name="password"
            value={formData.password}
            onChange={handleChange}
            placeholder={mode === 'register' ? 'Придумайте пароль' : 'Введите пароль'}
            required
          />
        </div>

        {mode === 'register' && (
          <div className="input-group">
            <label>Аватар</label>

            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="user"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
            {selectedFile && (
              <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <img
                  src={URL.createObjectURL(selectedFile)}
                  alt="Превью аватара"
                  style={{ width: '56px', height: '56px', borderRadius: '5px', objectFit: 'cover', border: '1px solid #ccc' }}
                />
                
              </div>
            )}

            <button
              type="button"
              onClick={handleAvatarButtonClick}
              className='button_foto'
              
            >
              {selectedFile
                ? ` ${selectedFile.name.length > 10 ? '...' + selectedFile.name.slice(-10) : selectedFile.name}`
                : 'Выбрать фото'}
            </button>

            
          </div>
        )}

        {mode === 'register' && (
          <div className="capcha">
            <label>Введите цифры с картинки</label>
            <div className='captcha_div2'>
               <div className="capcha_div">
              {USE_MOCK ? (
                <div className="capcha_img">Капча (мок)</div>
              ) : (
                <img
                  src={`${API.captcha}?t=${captchaKey}`}
                  alt="Капча"
                  style={{ border: '1px solid #ccc', borderRadius: 4, height: 60 }}
                  onClick={() => setCaptchaKey(Date.now())}
                  title="Нажмите, чтобы обновить"
                />
              )}
              <button
                type="button"
                onClick={() => setCaptchaKey(Date.now())}
                className='captcha_button'
              >
                Обновить
              </button>
            </div>
            <input
              type="text"
              value={captcha}
              onChange={(e) => setCaptcha(e.target.value)}
              placeholder={USE_MOCK ? 'В мок-режиме не нужно' : 'Введите код с картинки'}
              required={!USE_MOCK}
              maxLength={5}
              disabled={USE_MOCK}
              className='captcha_input'
            />


            </div>
           
          </div>
        )}

        <button type="submit" className="button_registr" disabled={isSubmitting}>
          {isSubmitting ? 'Обработка...' : mode === 'register' ? 'Зарегистрироваться' : 'Войти'}
        </button>

        <p style={{ marginTop: '15px', fontSize: '14px', color: '#666' }}>
          {mode === 'register' ? (
            <>
              Уже есть аккаунт?{' '}
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  toggleMode();
                }}
                style={{ color: '#007bff', cursor: 'pointer', textDecoration: 'none' }}
              >
                Войти
              </a>
            </>
          ) : (
            <>
              Нет аккаунта?{' '}
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  toggleMode();
                }}
                style={{ color: '#007bff', cursor: 'pointer', textDecoration: 'none' }}
              >
                Зарегистрироваться
              </a>
            </>
          )}
        </p>
      </form>
    </div>
      

      {showAvatarModal && (
        <div
          onClick={() => setShowAvatarModal(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 3000,
            padding: '16px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#222',
              color: '#fff',
              borderRadius: '14px',
              padding: '20px',
              width: '100%',
              maxWidth: '320px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              boxShadow: '0 8px 25px rgba(0,0,0,0.4)',
            }}
          >
            <h4 style={{ margin: '0 0 6px 0', textAlign: 'center', fontSize: '16px' }}>
              Загрузить аватар
            </h4>

            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              style={{
                padding: '12px',
                borderRadius: '8px',
                border: 'none',
                background: '#3b82f6',
                color: '#fff',
                fontSize: '15px',
                cursor: 'pointer',
                fontWeight: '500',
              }}
            >
              Сделать фото
            </button>

            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              style={{
                padding: '12px',
                borderRadius: '8px',
                border: 'none',
                background: '#374151',
                color: '#fff',
                fontSize: '15px',
                cursor: 'pointer',
                fontWeight: '500',
              }}
            >
              Выбрать из галереи
            </button>

            <button
              type="button"
              onClick={() => setShowAvatarModal(false)}
              style={{
                padding: '10px',
                borderRadius: '8px',
                border: 'none',
                background: 'transparent',
                color: '#ef4444',
                fontSize: '14px',
                cursor: 'pointer',
                marginTop: '4px',
              }}
            >
              Отмена
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default LoginForm;
