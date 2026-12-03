// src/api/request.js
import photo_user from '../image/photo_user.avif'

import { USE_MOCK } from "../../config";
import {
  MOCK_USERS,
  MOCK_UNREAD,
  MOCK_HISTORY,
  MOCK_LOGIN,
  MOCK_REGISTER,
  MOCK_CREATE_ROOM,
  MOCK_UPLOAD,
  MOCK_FRIENDS
} from './mock';

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

export async function request(url, options = {}) {
  if (!USE_MOCK) {
    const res = await fetch(url, { credentials: 'include', ...options });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  }

  await delay(150);

  // --- 1. Обработка пользователей (с поиском) ---
  if (url.includes('get_users.php')) {
    // Отделяем query-строку от пути
    const queryString = url.split('?')[1] || '';
    const params = new URLSearchParams(queryString);
    const search = (params.get('search') || '').trim().toLowerCase();

    if (search) {
      console.log(`[MOCK] Поиск пользователей по: "${search}"`);
      const filtered = MOCK_USERS.filter(u => {
        const fullName = `${u.first_name} ${u.last_name}`.toLowerCase();
        return fullName.includes(search);
      });
      console.log('[MOCK] Найдено:', filtered.length);
      return filtered;
    }
    return MOCK_USERS;
  }
  if (url.includes('remove_friend.php')) {
  console.log('[MOCK] Удаление друга');
  // В реальном моке можно было бы удалять из массива MOCK_FRIENDS,
  // но для простоты просто возвращаем успех.
  return { success: true };
}
if (url.includes('add_friend.php')) {
  console.log('[MOCK] Добавление друга:', options.body);
  return { success: true };
}
if (url.includes('delete_account.php')) {
  console.log('[MOCK] Удаление аккаунта');
  return { success: true };
}
if (url.includes('get_users_count.php')) {
  return { count: MOCK_USERS.length };
}
if (url.includes('/get_room_members.php')) {
  return [
    { id: 1, first_name: 'Вы', last_name: '(Создатель)', avatar_path: null },
    { id: 11, first_name: 'Маша', last_name: 'Машина', avatar_path: null },
  ];
}
if (url.includes('/get_rooms.php')) {
  return [
    {
      id: 1,
      name: 'Команда разработки',
      creator_id: 1, // <-- Вы создатель (сможете удалять группу и участников)
      members_count: 5,
      member_ids: [1, 11, 12], // <-- для проверки зелёной точки онлайн
      member_avatars: [
        photo_user,
        photo_user,
        null,
        photo_user,
      ],
    },
    {
      id: 2,
      name: 'Дизайн и UI',
      creator_id: 11, // <-- Создатель другой (вам будет доступен только выход)
      members_count: 3,
      member_ids: [1, 11],
      member_avatars: [
        photo_user,
        photo_user,
        photo_user,
      ],
    },
  ];
}


  if (url.includes('get_friends.php')) return MOCK_FRIENDS;
if (url.includes('get_friend_requests.php')) {
  // Возвращаем фейковую заявку, чтобы проверить, как выглядит точка
  return [
    {
      request_id: 999,
      sender_id: 11,
      sender_name: 'Маша Машина',
      sender_avatar: null,
      type: 'new_friend_request'
    },
    {
      request_id: 999,
      sender_id: 11,
      sender_name: 'Маша Машина',
      sender_avatar: null,
      type: 'new_friend_request'
    },
    {
      request_id: 999,
      sender_id: 11,
      sender_name: 'Маша Машина',
      sender_avatar: null,
      type: 'new_friend_request'
    },
    {
      request_id: 999,
      sender_id: 11,
      sender_name: 'Маша Машина',
      sender_avatar: null,
      type: 'new_friend_request'
    }
  ];
}
  // --- 2. Остальные эндпоинты ---
  if (url.includes('get_unread_counts.php')) return MOCK_UNREAD;
  if (url.includes('get_history.php'))       return MOCK_HISTORY;
  if (url.includes('create_room.php'))       return MOCK_CREATE_ROOM;
  if (url.includes('login.php'))             return MOCK_LOGIN;
  if (url.includes('register.php'))          return MOCK_REGISTER;
  if (url.includes('logout.php'))            return { success: true };
  if (url.includes('upload.php'))    return MOCK_UPLOAD;

  throw new Error(`[mock] Нет обработчика для ${url}`);
}