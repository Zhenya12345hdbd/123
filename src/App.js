import React, { useState, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { App as CapApp } from '@capacitor/app';
import LoginForm from './main/form/form';
import Main from './main/main';

// true = автономный локальный мок (без сети, обновлений и пушей)
// false = боевой сервер https://messa.work.gd
const IS_MOCK_MODE = false;
const API_BASE = 'https://messa.work.gd';

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [updateInfo, setUpdateInfo] = useState(null);

  useEffect(() => {
    const stored = localStorage.getItem('chat_user');
    if (stored) setCurrentUser(JSON.parse(stored));
    setIsLoading(false);
  }, []);

  // 1. Проверка обновлений APK при старте (только в боевом режиме)
  useEffect(() => {
    if (IS_MOCK_MODE || !Capacitor.isNativePlatform()) return;

    const checkAppUpdate = async () => {
      try {
        let currentCode = 0;
        if (Capacitor.isPluginAvailable('App')) {
          const info = await CapApp.getInfo();
          currentCode = Number(info.build) || 0;
        }

        const res = await fetch(`${API_BASE}/version.json?t=${Date.now()}`);
        if (!res.ok) return;
        const serverData = await res.json();

        if (Number(serverData.versionCode) > currentCode) {
          setUpdateInfo(serverData);
        }
      } catch (e) {
        console.error('Ошибка проверки обновлений:', e);
      }
    };

    checkAppUpdate();
  }, []);

  // 2. Регистрация Push-уведомлений (только в боевом режиме)
  useEffect(() => {
    if (
      IS_MOCK_MODE ||
      !currentUser ||
      !Capacitor.isNativePlatform() ||
      !Capacitor.isPluginAvailable('PushNotifications')
    ) {
      return;
    }

    const initPush = async () => {
      try {
        let perm = await PushNotifications.checkPermissions();
        if (perm.receive === 'prompt') {
          perm = await PushNotifications.requestPermissions();
        }
        if (perm.receive !== 'granted') return;

        await PushNotifications.removeAllListeners();

        await PushNotifications.addListener('registration', async (fcmToken) => {
          const authToken = localStorage.getItem('chat_token') || currentUser?.token || '';
          await fetch(`${API_BASE}/save_push_token.php`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
            },
            body: JSON.stringify({ fcm_token: fcmToken.value }),
          });
        });

        await PushNotifications.register();
      } catch (e) {
        console.error('Push init error:', e);
      }
    };

    initPush();
  }, [currentUser]);

  const handleAuthSuccess = (userData) => {
    localStorage.setItem('chat_user', JSON.stringify(userData));
    if (userData?.token) {
      localStorage.setItem('chat_token', userData.token);
    }
    setCurrentUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('chat_user');
    localStorage.removeItem('chat_token');
    setCurrentUser(null);
  };

  if (isLoading) return <div>Загрузка...</div>;

  return (
    <>
      {currentUser ? (
        <Main onLogout={handleLogout} initialUser={currentUser} />
      ) : (
        <LoginForm onAuthSuccess={handleAuthSuccess} />
      )}

      {/* Модальное окно предложения обновиться */}
      {updateInfo && (
        <div style={{
          position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 99999, padding: '20px'
        }}>
          <div style={{
            background: '#fff', borderRadius: '14px', padding: '22px',
            maxWidth: '340px', width: '100%', boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
            textAlign: 'center', color: '#222'
          }}>
            <h3 style={{ margin: '0 0 10px', fontSize: '18px' }}>
              Доступно обновление ({updateInfo.versionName})
            </h3>
            <p style={{ margin: '0 0 18px', fontSize: '14px', color: '#555', lineHeight: '1.4' }}>
              {updateInfo.notes || 'Вышла новая версия приложения с улучшениями и исправлениями.'}
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              <button
                onClick={() => setUpdateInfo(null)}
                style={{
                  flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #ddd',
                  background: '#f5f5f5', color: '#333', fontSize: '14px', cursor: 'pointer'
                }}
              >
                Позже
              </button>
              <button
                onClick={() => {
                  window.location.href = updateInfo.apkUrl;
                }}
                style={{
                  flex: 1, padding: '10px', borderRadius: '8px', border: 'none',
                  background: '#0088cc', color: '#fff', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer'
                }}
              >
                Скачать
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default App;
