import './main.css';
import './media.css';
import { useRef, useState, useMemo, useEffect } from 'react';
import ForwardModal from './form/ForwardModal';
import CreateGroupModal from './form/CreateGroupModal';
import FriendRequestModal from './form/FriendRequestModal';

import Sidebar from './form/Sidebar';
import MessageInput from './form/MessageInput';
import MessageList from './form/MessageList';
import ChatHeader from './form/ChatHeader';
import GroupInfoModal from './form/GroupInfoModal';

import { useUsers } from './hooks/useUsers';
import { sizeImage } from './hooks/size_image';
import { useUnreadCounts } from './hooks/useUnreadCounts';
import { useWebSocket } from './hooks/useWebSocket';
import { usePendingFiles } from './hooks/usePendingFiles';
import { useChatRooms } from './hooks/useChatRooms';
import { useChatHistory } from './hooks/useChatHistory';
import { useFriends } from './hooks/useFriends';
import { fetchFriendRequests } from './api/users';
import { uploadImage } from './api/upload';
import { useGroups } from './hooks/useGroups';
import UserProfileModal from './form/UserProfileModal';
import { useSwipe } from './hooks/useSwipe';
import { Capacitor } from '@capacitor/core';
import { Badge } from '@capawesome/capacitor-badge';
import { useFaviconBadge } from './hooks/useFaviconBadge';
import { deleteAccount } from './api/users';
import ConfirmModal from './form/ConfirmModal';
import { API } from '../config';
import { request } from './api/request';




function Main({ onLogout }) {
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [friendRequests, setFriendRequests] = useState([]); // <-- Заявки в друзья
const [selectedGroupInfo, setSelectedGroupInfo] = useState(null);
  const [activeRoomId, setActiveRoomId] = useState(null);
  const [activeChatId, setActiveChatId] = useState(null);
  const [activeChatName, setActiveChatName] = useState('');
  const [messageToForward, setMessageToForward] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const chatRef = useRef(null);
  const activeRoomIdRef = useRef(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [showUserProfile, setShowUserProfile] = useState(false);
  const [hide, setHide] = useState(false)
  const [idsToDelete, setIdsToDelete] = useState(null);
  const [errorModalMessage, setErrorModalMessage] = useState('');
  const [selectedRequest, setSelectedRequest] = useState(null);

  

  const [currentUser, setCurrentUser] = useState(() =>
  JSON.parse(localStorage.getItem('chat_user') || 'null')
);

  const { friends, isLoading: isLoadingFriends, loadFriends, setFriends } = useFriends(currentUser);
  const { users, searchResults, isSearching, search, clearSearch } = useUsers();
  const { unreadCounts, clearForUser, incrementForUser } = useUnreadCounts(currentUser);

 const {
  pendingFiles,
  handleImageSelect,
  handleImageCancel,
  handleRemoveSingleFile,
  clear: clearPendingFiles,
} = usePendingFiles((msg) => setErrorModalMessage(msg));

  const {
    messages,
    hasMore,
    isLoadingMore,
    setInitial,
    setRoomId,
    appendMessage,
    patchMessage,
    removeMessage,
    loadOlder,
  } = useChatHistory(currentUser);
  const { groups, loadGroups, isLoadingGroups } = useGroups(currentUser);

  const swipeHandlers = useSwipe({
    onSwipeRight: () => setHide(true), // свайп вправо — открыть меню
    onSwipeLeft: () => setHide(false),   // свайп влево — закрыть
  });

  useEffect(() => {
  if (!currentUser) return;

  let lastPing = Date.now();

  const handleVisibilityChange = () => {
    // Срабатывает ровно в тот момент, когда вы кликнули на вкладку или открыли приложение
    if (document.visibilityState === 'visible') {
      const now = Date.now();
      // Не дёргаем сервер чаще, чем раз в 1 минуту при случайном переключении вкладок
      if (now - lastPing > 60_000) {
        lastPing = now;
        request(`${API.base}/ping.php`).catch(() => {
          // Если сессия всё-таки истекла (например, спустя месяц), можно разлогинить:
          // onLogout?.();
        });
      }
    }
  };

  document.addEventListener('visibilitychange', handleVisibilityChange);
  return () => {
    document.removeEventListener('visibilitychange', handleVisibilityChange);
  };
}, [currentUser]);

 
const closeChatWithUser = (targetUserId) => {
  if (!targetUserId) return;

  // Проверяем, что открыт именно личный чат (не группа — у групп нет совпадения по user_id среди друзей, или можно проверить !groups.some(g => g.id === activeChatId))
  const isGroupOpen = groups.some((g) => String(g.id) === String(activeChatId));
  if (!isGroupOpen && String(activeChatId) === String(targetUserId)) {
    setActiveChatId(null);
    setActiveChatName('');
    setActiveRoomId(null);
    activeRoomIdRef.current = null;
    setRoomId(null);
    setInitial([], false);
    setSelectedIds([]);
  }
};


const toggleSelectMessage = (msgId) => {
  setSelectedIds((prev) =>
    prev.includes(msgId) ? prev.filter((id) => id !== msgId) : [...prev, msgId]
  );
};

// Сброс выделения
const clearSelection = () => setSelectedIds([]);

const handleAddGroupMembers = (roomId, memberIds) => {
  if (!isConnected || !memberIds.length) return;
  send({
    type: 'add_group_members',
    room_id: roomId,
    members: memberIds,
  });
};
// Массовое удаление
const handleBulkDelete = () => {
  if (selectedIds.length === 0) return;
  setIdsToDelete([...selectedIds]);
}
const validFriendKeys = new Set(friends.map((f) => String(f.id)));
const validGroupKeys = new Set(groups.map((g) => `group_${g.id}`));
const totalUnread = Object.entries(unreadCounts || {}).reduce(
  (sum, [key, count]) => {
    if (validFriendKeys.has(key) || validGroupKeys.has(key)) {
      return sum + (Number(count) || 0);
    }
    return sum;
  },
  0
);
useFaviconBadge(totalUnread);

useEffect(() => {
  // 3. Пишем цифру в самом начале текста вкладки браузера
  document.title = totalUnread > 0 ? `(${totalUnread}) Чат` : 'Чат';

  // 4. Обновляем бейдж для Android APK / PWA
  if (Capacitor.isNativePlatform()) {
    Badge.set({ count: totalUnread }).catch((err) =>
      console.error('Ошибка установки бейджа:', err)
    );
  } else if ('setAppBadge' in navigator) {
    if (totalUnread > 0) {
      navigator.setAppBadge(totalUnread).catch(() => {});
    } else {
      navigator.clearAppBadge().catch(() => {});
    }
  }
}, [totalUnread]);


// Массовая пересылка
const handleBulkForward = () => {
  const selectedMsgs = messages.filter((m) => selectedIds.includes(m.id));
  setMessageToForward(selectedMsgs);
  clearSelection();
};

  useEffect(() => {
    const loadRequests = async () => {
      try {
        const data = await fetchFriendRequests();
        setFriendRequests(data);
      } catch (err) {
        console.error('Ошибка загрузки заявок:', err);
      }
    };
    if (currentUser) {
      loadRequests();
    }
  }, [currentUser]);
  const { isConnected, send } = useWebSocket({
    currentUser,
    activeRoomIdRef,
    onMessage: (data) => {
      if (data.__read) {
        patchMessage(data.message_id, { is_read: 1 });
        return;
      }
       if (data.type === 'message_deleted') {
        removeMessage(data.message_id);
    return; 
    }

      appendMessage(data);
    },
    onUserProfileUpdated: (data) => {
  loadFriends();
  loadGroups();
  if (String(activeChatId) === String(data.user_id)) {
    setActiveChatName(`${data.first_name} ${data.last_name}`.trim());
  }
},
    onUnreadIncrement: incrementForUser,
    onStatus: ({ userId, isOnline }) => {
      setOnlineUsers((prev) =>
        isOnline
          ? prev.includes(userId) ? prev : [...prev, userId]
          : prev.filter((id) => id !== userId)
      );
    },
    // 2. ДОБАВЛЯЕМ КОЛБЭКИ ДЛЯ ДРУЗЕЙ
    onNewRequest: (data) => {
  setFriendRequests((prev) => {
    const exists = prev.some(
      (req) =>
        String(req.sender_id) === String(data.sender_id) ||
        (data.request_id && String(req.request_id) === String(data.request_id))
    );
    if (exists) {
      return prev.map((req) =>
        String(req.sender_id) === String(data.sender_id) ? { ...req, ...data } : req
      );
    }
    return [data, ...prev];
  });
},

    onRequestHandled: (data) => {
         if (data.action === 'accept') {
    loadFriends(); 
    alert('Ваша заявка в друзья принята!');
  } else {
    alert('Ваша заявка отклонена');
  }
},

onFriendListUpdated: (data) => {
  loadFriends();
  if (data?.target_id) {
    closeChatWithUser(data.target_id);
  }
},
onGroupListUpdated: () => {
      console.log('Запускаем loadGroups()');
      loadGroups();
    },
    onGroupDeleted: (deletedRoomId) => {
      loadGroups();
      if (String(activeRoomIdRef.current) === String(deletedRoomId)) {
        setActiveRoomId(null);
        setActiveChatId(null);
        setActiveChatName('');
      }
    },

    
  });

  // 3. Теперь sendFriendRequest может использовать send
  const sendFriendRequest = (targetId) => {
    send({ type: 'send_request', target_id: targetId });
  };
 const handleRemoveFriend = (friendId) => {
  send({ type: 'remove_friend', target_id: friendId });
  setFriends((prev) => prev.filter((f) => String(f.id) !== String(friendId)));
  closeChatWithUser(friendId);
};
const handleDeleteMessage = (msgId) => {
  setIdsToDelete([msgId]);
};
const handleUserUpdated = (updatedUser) => {
  setCurrentUser(updatedUser);
  localStorage.setItem('chat_user', JSON.stringify(updatedUser));

  send({
    type: 'profile_updated',
    first_name: updatedUser.first_name,
    last_name: updatedUser.last_name,
    avatar_path: updatedUser.avatar_path,
  });
};



  const handleRequestAction = (requestId, action) => {
    send({ type: 'handle_request', request_id: requestId, action });
    // Убираем заявку из локального состояния
    setFriendRequests(prev => prev.filter(r => r.request_id !== requestId));
  };
    const handleDeleteAccount = async () => {
    const isConfirmed = window.confirm(
      'Вы уверены, что хотите удалить аккаунт? Вся ваша переписка будет безвозвратно удалена.'
    );
    if (!isConfirmed) return;

    try {
      await deleteAccount();
      localStorage.removeItem('chat_user');
      localStorage.removeItem('chat_token');
      if (onLogout) onLogout();
    } catch (err) {
      console.error(err);
      alert('Не удалось удалить аккаунт. Попробуйте позже.');
    }
  };

  const { openRoom } = useChatRooms({ currentUser, activeRoomIdRef });

 const handleClientClick = async (userId, name, isGroup = false) => {
  setSelectedIds([])
    await openRoom({
      userId,
      name,
      isGroup,
      onOpen: ({ roomId, chatId, chatName }) => {
        setActiveRoomId(roomId);
        setActiveChatId(chatId);
        setActiveChatName(chatName);
        setRoomId(roomId);
        clearForUser(isGroup ? `group_${userId}` : userId);
      },
      onLoaded: (msgs, more) => setInitial(msgs, more),
    });

    if (activeRoomIdRef.current) {
      send({
        type: 'mark_all_read',
        room_id: activeRoomIdRef.current,
      });
    }
  };

  const sendMessage = (text) => {
    if (!activeRoomId) {
      alert('Сначала выберите собеседника слева!');
      return;
    }
    const ok = send({
      type: 'message',
      text,
      room_id: activeRoomId,
    });
    if (!ok) alert('Сервер не подключен!');
  };

  const sendImages = async (text = '') => {
    if (!activeRoomId) return;
    if (pendingFiles.length === 0 && !text.trim()) return;

    setIsUploading(true);

    const uploaded = [];
for (const file of pendingFiles) {
  try {
    const data = await uploadImage(file);
    if (data?.error) {
      setErrorModalMessage(`Ошибка загрузки "${file.name}": ${data.error}`);
    } else if (data) {
      uploaded.push(data);
    }
  } catch (err) {
    console.error('Ошибка загрузки файла:', file.name, err);
    setErrorModalMessage(err.message || `Не удалось загрузить файл "${file.name}"`);
  }
}

    setIsUploading(false);
    clearPendingFiles();

    if (uploaded.length === 0 && !text.trim()) return;

    const ok = send({
      type: 'file_batch_with_text',
      room_id: activeRoomIdRef.current,
      file_paths: uploaded,
      text: text.trim(),
    });

    if (!ok) alert('Нет соединения с чатом');
  };
const handleForwardToFriend = (friendId, isGroup = false) => {
  if (!messageToForward) return;

  const list = Array.isArray(messageToForward) ? messageToForward : [messageToForward];
  if (list.length === 0) return;

    const forwardedItems = list.flatMap((m) => {
    const hasOwnContent =
      (m.text && m.text.trim() !== '') ||
      (Array.isArray(m.file_paths) && m.file_paths.length > 0);

    // Если это уже пересланное сообщение без своего текста/файлов — достаём вложенные
    if (!hasOwnContent && Array.isArray(m.forwarded_messages) && m.forwarded_messages.length > 0) {
      return m.forwarded_messages.map((nested) => ({
        id: nested.id,
        forwarded_from_id: nested.forwarded_from_id ?? nested.from,
        forwarded_first_name: nested.forwarded_first_name || 'Пользователь',
        forwarded_last_name: nested.forwarded_last_name || '',
        forwarded_time: nested.forwarded_time || nested.time || '00:00',
        text: nested.text || '',
        file_paths: Array.isArray(nested.file_paths)
          ? nested.file_paths.filter((f) => f && f.path)
          : [],
      }));
    }

    const nameParts = (m.username || 'Пользователь').split(' ');
    return [
      {
        id: m.id,
        forwarded_from_id: m.from,
        forwarded_first_name: nameParts[0] || 'Пользователь',
        forwarded_last_name: nameParts.slice(1).join(' ') || '',
        forwarded_time: m.time || '00:00',
        text: m.text || '',
        file_paths: Array.isArray(m.file_paths)
          ? m.file_paths.filter((f) => f && f.path)
          : [],
      },
    ];
  });

  send({
    type: 'forward_message',
    target_user_id: friendId,
    is_group: isGroup,
    forwarded_messages: forwardedItems,
  });

  setMessageToForward(null);
};

 const handleOpenForward = (msg) => {
  setMessageToForward(msg);
};
const handleCreateGroup = (name, memberIds) => {
  if (!isConnected) {
    alert('Нет соединения с сервером');
    return;
  }

  send({
    type: 'create_group',
    name,
    members: memberIds,
  });

  setShowCreateGroup(false);
}
const combinedList = [
    ...groups.map((g) => ({
      ...g,
      isGroup: true,
      displayName: g.name,
      uniqueKey: `group_${g.id}`,
    })),
    ...friends.map((u) => ({
      ...u,
      isGroup: false,
      displayName: `${u.first_name} ${u.last_name}`,
      uniqueKey: `user_${u.id}`,
    })),
  ];

  // 2. Поиск по общему списку
 
  // 3. Сортировка: группы -> онлайн-друзья -> остальные по алфавиту
  const sortedList = [...combinedList].sort((a, b) => {
    if (a.isGroup !== b.isGroup) return a.isGroup ? -1 : 1;

    if (!a.isGroup && !b.isGroup) {
      const aOnline = onlineUsers.some((id) => String(id) === String(a.id));
      const bOnline = onlineUsers.some((id) => String(id) === String(b.id));
      if (aOnline !== bOnline) return aOnline ? -1 : 1;
    }

    return a.displayName.localeCompare(b.displayName, 'ru');
  });
 const handleDeleteGroup = (roomId) => {
  if (!isConnected) return;
  send({
    type: 'delete_group',
    room_id: roomId,
  });
};
const handleLeaveGroup = (roomId) => {
  if (!isConnected) return;
  send({
    type: 'remove_group_member',
    room_id: roomId,
  });
};
const handleKickMember = (roomId, targetUserId) => {
  if (!isConnected) return;
  send({
    type: 'remove_group_member',
    room_id: roomId,
    user_id: targetUserId,
  });
};
const handleBurger = () => {
    setHide(!hide);
    
  };


  return (
    <div className="main">
       <Sidebar
        onLogout={onLogout}
        onlineUsers={onlineUsers}
        currentUser={currentUser}
        onClientClick={handleClientClick}
        activeChatId={activeChatId}
        unreadCounts={unreadCounts}
        friends={friends}
        loadFriends={loadFriends}
        isLoadingFriends={isLoadingFriends}
        onRemoveFriend={handleRemoveFriend}
        onCreateGroup={() => setShowCreateGroup(true)}
        groups={sortedList} // <-- ИСПРАВЛЕНО: передаём чистый массив groups, а не sortedList
        isLoadingGroups={isLoadingGroups}
        onDeleteGroup={handleDeleteGroup}
        onLeaveGroup={handleLeaveGroup}
        onOpenGroupInfo={(group) => setSelectedGroupInfo(group)}
        onOpenProfile={() => setShowUserProfile(true)}
        hide = {hide}
        handleBurger = {handleBurger}
        
      />

      <div className="main_big">
        <ChatHeader
          title={activeRoomId ? activeChatName : 'Выберите собеседника'}
          isConnected={isConnected}
          onSearch={search}
          searchResults={searchResults}
          isSearching={isSearching}
          onClientClick={handleClientClick}
          clearSearch={clearSearch}
          friends={friends}
          onSendRequest={sendFriendRequest}
          friendRequests={friendRequests}
          onHandleRequest={handleRequestAction}
          selectedIds={selectedIds}
        clearSelection={clearSelection}
        handleBulkForward={handleBulkForward}
        handleBulkDelete={handleBulkDelete}
        
        
        />

        <MessageList
          messages={messages}
          currentUser={currentUser}
          chatRef={chatRef}
          isConnected={isConnected}
          unreadCounts={unreadCounts}
          sizeImage={sizeImage}
          hasMore={hasMore}
          isLoadingMore={isLoadingMore}
          onLoadOlder={loadOlder}
          onForwardMessage={handleOpenForward}
          onDeleteMessage={handleDeleteMessage}
          selectedIds={selectedIds}
          onToggleSelect={toggleSelectMessage}
          handleBurger = {handleBurger}
          swipeHandlers = {swipeHandlers}
          hide={hide}
          activeRoomId={activeRoomId}
          friendRequests = {friendRequests}
          friends={friends}
          handleClientClick={handleClientClick}
          groups={groups}
          onSelectRequest={(req) => setSelectedRequest(req)}
        />

        {activeRoomId && (
          <MessageInput
            onSend={sendMessage}
            onImageSelect={handleImageSelect}
            onImageSend={sendImages}
            onImageCancel={handleImageCancel}
            onRemoveSingleFile={handleRemoveSingleFile}
            pendingFiles={pendingFiles}
            isUploading={isUploading}
            hide = {hide}
          />
        )}
            {messageToForward && (
      <ForwardModal
        friends={sortedList}
        onClose={() => setMessageToForward(null)}
        onForward={handleForwardToFriend}
      />
    )}
    <ConfirmModal
  isOpen={Boolean(errorModalMessage)}
  title="Ошибка загрузки"
  message={errorModalMessage}
  confirmText="Понятно"
  cancelText=""
  onConfirm={() => setErrorModalMessage('')}
  onClose={() => setErrorModalMessage('')}
/>

        {!activeRoomId && (
          <div style={{ textAlign: 'center', color: '#888', padding: '20px' }}>
            Нажмите на пользователя слева, чтобы начать приватный чат
          </div>
        )}

         {showCreateGroup && (
        <CreateGroupModal 
          friends={friends} 
          onClose={() => setShowCreateGroup(false)} 
          onCreate={handleCreateGroup} 
        />
      )}
      {selectedGroupInfo && (
        <GroupInfoModal
          group={selectedGroupInfo}
          friends={friends}
          currentUserId={currentUser?.id}
          onlineUsers={onlineUsers}
          onClose={() => setSelectedGroupInfo(null)}
          onKickMember={handleKickMember}
          onDeleteGroup={handleDeleteGroup}
          onLeaveGroup={handleLeaveGroup}
          onAddMembers={handleAddGroupMembers}
        />
          )}
          {selectedRequest && (
            <FriendRequestModal
              request={selectedRequest}
              onClose={() => setSelectedRequest(null)}
              onAction={handleRequestAction}
            />
          )}
          {showUserProfile && (
            <UserProfileModal
              user={currentUser}
              onClose={() => setShowUserProfile(false)}
              onUserUpdated={handleUserUpdated}
              handleDeleteAccount={handleDeleteAccount}
            />
          )}
          <ConfirmModal
            isOpen={Boolean(idsToDelete)}
            title={idsToDelete?.length > 1 ? 'Удаление сообщений' : 'Удаление сообщения'}
            message={
              idsToDelete?.length > 1
                ? `Вы действительно хотите удалить выбранные сообщения (${idsToDelete.length})?`
                : 'Вы действительно хотите удалить это сообщение?'
            }
            confirmText="Удалить"
            cancelText="Отмена"
            onConfirm={() => {
              if (idsToDelete) {
                idsToDelete.forEach((id) => {
                  send({ type: 'delete_message', message_id: id });
                });
                clearSelection();
              }
              setIdsToDelete(null);
            }}
            onClose={() => setIdsToDelete(null)}
          />

      </div>
    </div>
  );
}

export default Main;