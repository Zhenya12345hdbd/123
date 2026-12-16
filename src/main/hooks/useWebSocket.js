import { useEffect, useRef, useState } from 'react';
import { USE_MOCK, WS_URL } from '../../config';

export function useWebSocket({
  currentUser,
  activeRoomIdRef,
  onMessage,
  onUnreadIncrement,
  onStatus,
  onNewRequest,
  onRequestHandled,
  onFriendListUpdated,
  onGroupListUpdated,
  onGroupDeleted,
  onUserProfileUpdated
}) {
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef(null);
  const handlersRef = useRef({
    onFriendListUpdated,
    onGroupListUpdated,
    onGroupDeleted,
    onUserProfileUpdated,
  });

  useEffect(() => {
    handlersRef.current = {
      onFriendListUpdated,
      onGroupListUpdated,
      onGroupDeleted,
      onUserProfileUpdated,
    };
  });

  useEffect(() => {
    if (!currentUser) return;

        // === МОК (2 тестовых оповещения) ===
    if (USE_MOCK) {
      setIsConnected(true);

      const mockIncoming = [
        {
          id: Date.now() + 1,
          type: 'message',
          from: 11,
          room_id: 991, // другой чат, чтобы сработал счётчик непрочитанных
          username: 'Маша Машина',
          text: 'Первое тестовое оповещение!',
          time: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
          is_read: 0,
          avatar_path: null,
        },
        {
          id: Date.now() + 2,
          type: 'message',
          from: 12,
          room_id: 992,
          username: 'Иван Иванов',
          text: 'Второе тестовое оповещение!',
          time: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
          is_read: 0,
          avatar_path: null,
        },
      ];
         const tMockImages = setTimeout(() => {
        onMessage({
          id: Date.now() + 555,
          type: 'file_batch_with_text',
          from: 11,
          room_id: activeRoomIdRef.current || 1,
          username: 'Маша Машина',
          text: 'Тест сетки из 5 картинок',
          file_paths: [
            { path: 'https://picsum.photos', type: 'images', name: 'photo_1.jpg' },
            { path: 'https://picsum.photos', type: 'images', name: 'photo_2.jpg' },
            { path: 'https://picsum.photos', type: 'images', name: 'photo_3.jpg' },
            { path: 'https://picsum.photos', type: 'images', name: 'photo_4.jpg' },
            { path: 'https://picsum.photos', type: 'images', name: 'photo_5.jpg' },
          ],
          time: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
          is_read: 0,
          avatar_path: null,
        });
      }, 1500);

      const t1 = setTimeout(() => {
        if (String(activeRoomIdRef.current) === String(mockIncoming[0].room_id)) {
          onMessage(mockIncoming[0]);
        } else {
          onUnreadIncrement?.(mockIncoming[0].from);
        }
      }, 2000);

      const t2 = setTimeout(() => {
        if (String(activeRoomIdRef.current) === String(mockIncoming[1].room_id)) {
          onMessage(mockIncoming[1]);
        } else {
          onUnreadIncrement?.(mockIncoming[1].from);
        }
      }, 4000);

      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }

    // === МОК ===
    if (USE_MOCK) {
      setIsConnected(true);
      const t = setTimeout(() => {
        onMessage({
          id: Date.now(),
          type: 'message',
          from: 11,
          room_id: activeRoomIdRef.current || 1,
          username: 'Маша Машина',
          text: 'Мок-сообщение в реальном времени',
          time: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
          is_read: 0,
          avatar_path: null,
        });
      }, 3000);
      return () => clearTimeout(t);
    }

    // === РЕАЛЬНЫЙ WS ===
        // === РЕАЛЬНЫЙ WS С ВОССТАНОВЛЕНИЕМ ПОСЛЕ СНА ===
    let isUnmounted = false;
    let reconnectTimer = null;
    let pingTimer = null;

    const markRead = (roomId) => {
      if (socketRef.current?.readyState === WebSocket.OPEN) {
        socketRef.current.send(
          JSON.stringify({ type: 'mark_all_read', room_id: roomId })
        );
      }
    };

    const handleIncomingChat = (data) => {
      const senderId = data.from ?? data.user_id ?? data.sender_id;
      const isActive = String(data.room_id) === String(activeRoomIdRef.current);
      const fromOther = String(senderId) !== String(currentUser.id);

      if (isActive) {
        onMessage(data);
        if (fromOther) markRead(data.room_id);
      } else if (fromOther) {
        const targetKey = data.is_group ? `group_${data.room_id}` : String(senderId);
        if (targetKey && targetKey !== 'undefined') {
          onUnreadIncrement(targetKey);
        }
      }
    };

    const connect = () => {
      if (isUnmounted) return;
      if (
        socketRef.current &&
        (socketRef.current.readyState === WebSocket.OPEN ||
          socketRef.current.readyState === WebSocket.CONNECTING)
      ) {
        return;
      }

      const socket = new WebSocket(WS_URL);
      socketRef.current = socket;

      socket.onopen = () => {
        setIsConnected(true);
        socket.send(
          JSON.stringify({
            type: 'auth',
            token: localStorage.getItem('chat_token') || '',
          })
        );

        clearInterval(pingTimer);
        pingTimer = setInterval(() => {
          if (socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({ type: 'ping' }));
          }
        }, 25000);
      };

      socket.onmessage = (event) => {
        let data;
        try {
          data = JSON.parse(event.data);
        } catch (e) {
          console.error('Ошибка парсинга:', e);
          return;
        }

        switch (data.type) {
          case 'message':
          case 'image_batch':
          case 'image_batch_with_text':
          case 'file_batch_with_text':
            handleIncomingChat(data);
            break;

          case 'image': {
            const normalized = {
              ...data,
              type: 'image_batch',
              image_paths: [data.image_path],
            };
            handleIncomingChat(normalized);
            break;
          }

          case 'user_profile_updated':
            handlersRef.current.onUserProfileUpdated?.(data);
            break;

          case 'message_read':
            onMessage({ ...data, __read: true });
            break;

          case 'new_friend_request':
            onNewRequest?.(data);
            break;

          case 'request_handled':
            onRequestHandled?.(data);
            break;

          case 'message_deleted':
            onMessage({ type: 'message_deleted', message_id: data.message_id });
            break;

          case 'friend_list_updated':
            handlersRef.current.onFriendListUpdated?.();
            break;

          case 'group_list_updated':
            handlersRef.current.onGroupListUpdated?.(data);
            break;

          case 'group_deleted':
            handlersRef.current.onGroupDeleted?.(data.room_id);
            break;

          case 'user_status':
            onStatus?.({ userId: data.user_id, isOnline: data.is_online });
            break;

          default:
            break;
        }
      };

      socket.onclose = () => {
        setIsConnected(false);
        clearInterval(pingTimer);
        if (!isUnmounted) {
          clearTimeout(reconnectTimer);
          reconnectTimer = setTimeout(connect, 2000);
        }
      };

      socket.onerror = () => {
        socket.close();
      };
    };

    const handleWakeUp = () => {
      if (!socketRef.current || socketRef.current.readyState === WebSocket.CLOSED) {
        connect();
      }
    };

    connect();
    window.addEventListener('online', handleWakeUp);
    window.addEventListener('focus', handleWakeUp);
    document.addEventListener('visibilitychange', handleWakeUp);

    return () => {
      isUnmounted = true;
      clearTimeout(reconnectTimer);
      clearInterval(pingTimer);
      window.removeEventListener('online', handleWakeUp);
      window.removeEventListener('focus', handleWakeUp);
      document.removeEventListener('visibilitychange', handleWakeUp);
      socketRef.current?.close();
    };
  }, [currentUser]);


  const send = (payload) => {
    if (USE_MOCK) {
      if (payload.type === 'message' && payload.text) {
        onMessage({
          id: Date.now() + Math.random(),
          type: 'message',
          from: currentUser.id,
          room_id: payload.room_id,
          username: `${currentUser.first_name} ${currentUser.last_name}`,
          text: payload.text,
          time: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
          is_read: 0,
          avatar_path: currentUser.avatar_path,
        });
        return true;
      }

      if (payload.type === 'send_request') {
        setTimeout(() => {
          onNewRequest?.({
            type: 'new_friend_request',
            sender_id: 11,
            sender_name: 'Маша Машина',
            sender_avatar: null,
            request_id: Date.now(),
          });
        }, 1000);
        return true;
      }

      if (payload.type === 'create_group') {
        setTimeout(() => handlersRef.current.onGroupListUpdated?.(), 200);
        return true;
      }

      if (payload.type === 'delete_group') {
        setTimeout(() => handlersRef.current.onGroupDeleted?.(payload.room_id), 200);
        return true;
      }

      if (payload.type === 'remove_group_member') {
        if (payload.user_id && String(payload.user_id) !== String(currentUser.id)) {
          setTimeout(() => handlersRef.current.onGroupListUpdated?.(), 200);
        } else {
          setTimeout(() => handlersRef.current.onGroupDeleted?.(payload.room_id), 200);
        }
        return true;
      }
      if (payload.type === 'add_group_members') {
        setTimeout(() => {
          handlersRef.current.onGroupListUpdated?.();
        }, 200);
        return true;
      }

      if (payload.type === 'delete_message') {
        setTimeout(() => {
          onMessage({ type: 'message_deleted', message_id: payload.message_id });
        }, 150);
        return true;
      }
      if (payload.type === 'file_batch_with_text') {
  onMessage({
    id: Date.now() + Math.random(),
    type: 'file_batch_with_text',
    from: currentUser.id,
    room_id: payload.room_id,
    username: `${currentUser.first_name} ${currentUser.last_name}`,
    text: payload.text || '',
    file_paths: payload.file_paths || [],
    time: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
    is_read: 0,
    avatar_path: currentUser.avatar_path,
  });
  return true;
}

     if (payload.type === 'forward_message') {
  setTimeout(() => {
    onMessage({
      id: Date.now() + Math.random(),
      type: 'message',
      from: currentUser.id,
      to: payload.target_user_id,
      room_id: activeRoomIdRef.current || 1,
      username: `${currentUser.first_name} ${currentUser.last_name}`,
      text: '',
      file_paths: null,
      forwarded_messages: payload.forwarded_messages || [],
      time: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
      is_read: 0,
      avatar_path: currentUser.avatar_path,
      is_group: Boolean(payload.is_group),
    });
  }, 200);
  return true;
}

      return true;
    }

    const socket = socketRef.current;
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(payload));
      return true;
    }
    return false;
  };

  return { socketRef, isConnected, send };
}
