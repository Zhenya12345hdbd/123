import React, { useState, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import LoginForm from './main/form/form';
import Main from './main/main';

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem('chat_user');
    if (stored) setCurrentUser(JSON.parse(stored));
    setIsLoading(false);
  }, []);

  // Регистрация Push-уведомлений при наличии авторизованного пользователя
  useEffect(() => {
    if (!currentUser || !Capacitor.isNativePlatform()) return;

    const initPush = async () => {
      try {
        let perm = await PushNotifications.checkPermissions();
        if (perm.receive === 'prompt') {
          perm = await PushNotifications.requestPermissions();
        }
        if (perm.receive !== 'granted') return;

        await PushNotifications.removeAllListeners();

        await PushNotifications.addListener('registration', async (fcmToken) => {
          await fetch('/save_push_token.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fcm_token: fcmToken.value }),
          });
        });

        await PushNotifications.addListener('registrationError', (err) => {
          console.error('Ошибка регистрации Push:', err);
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
    setCurrentUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('chat_user');
    localStorage.removeItem('chat_token');
    setCurrentUser(null);
  };

  if (isLoading) return <div>Загрузка...</div>;

  return currentUser ? (
    <Main onLogout={handleLogout} initialUser={currentUser} />
  ) : (
    <LoginForm onAuthSuccess={handleAuthSuccess} />
  );
}

export default App;
