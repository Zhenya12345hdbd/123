import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './reset.css';

// Глобальный перехватчик fetch: берёт chat_token и восстанавливает/проверяет сессию
const originalFetch = window.fetch;
window.fetch = async (url, options = {}) => {
  const token = localStorage.getItem('chat_token');

  const headers = new Headers(options.headers || {});
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await originalFetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (response.status === 401 && !String(url).includes('login.php')) {
    localStorage.removeItem('chat_token');
    localStorage.removeItem('chat_user');
    window.location.reload();
  }

  return response;
};

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
