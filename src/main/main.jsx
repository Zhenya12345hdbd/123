import './main.css';
import { useRef, useState, useMemo, useEffect } from 'react';
import ForwardModal from './form/ForwardModal';
import CreateGroupModal from './form/CreateGroupModal';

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

  const currentUser = useMemo(
    () => JSON.parse(localStorage.getItem('chat_user') || 'null'),
    []
  );

  const { friends, isLoading: isLoadingFriends, loadFriends } = useFriends(currentUser);
  const { users, searchResults, isSearching, search, clearSearch } = useUsers();
  const { unreadCounts, clearForUser, incrementForUser } = useUnreadCounts(currentUser);

  const {
    pendingFiles,
    handleImageSelect,
    handleImageCancel,
    handleRemoveSingleFile,
    clear: clearPendingFiles,
  } = usePendingFiles();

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
 
useEffect(() => {
  const handleKeyDown = (e) => {
    if (e.key === 'Escape' && selectedIds.length > 0) {
      setSelectedIds([]);
    }
  };
  window.addEventListener('keydown', handleKeyDown);
  return () => window.removeEventListener('keydown', handleKeyDown);
}, [selectedIds.length]);

const toggleSelectMessage = (msgId) => {
  setSelectedIds((prev) =>
    prev.includes(msgId) ? prev.filter((id) => id !== msgId) : [...prev, msgId]
  );
};

// Сброс выделения
const clearSelection = () => setSelectedIds([]);

// Массовое удаление
const handleBulkDelete = () => {
  if (!window.confirm(`Удалить выбранные сообщения (${selectedIds.length})?`)) return;
  selectedIds.forEach((id) => {
    send({ type: 'delete_message', message_id: id });
  });
  clearSelection();
};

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
      setFriendRequests((prev) => [...prev, data]);
    },
    onRequestHandled: (data) => {
         if (data.action === 'accept') {
    loadFriends(); 
    alert('Ваша заявка в друзья принята!');
  } else {
    alert('Ваша заявка отклонена');
  }
},

onFriendListUpdated: () => {
  console.log('Сервер сообщил об обновлении списка друзей (для того, кто принял)');
  loadFriends(); // Перезапрашиваем друзей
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
};
const handleDeleteMessage = (msgId) => {
  if (window.confirm('Удалить это сообщение?')) {
    send({ type: 'delete_message', message_id: msgId });
  }
};



  const handleRequestAction = (requestId, action) => {
    send({ type: 'handle_request', request_id: requestId, action });
    // Убираем заявку из локального состояния
    setFriendRequests(prev => prev.filter(r => r.request_id !== requestId));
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
        if (data) uploaded.push(data);
      } catch (err) {
        console.error('Ошибка загрузки файла:', file.name, err);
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

  // 1. Склеиваем весь текст через перенос строки (подписывая авторов, если их несколько)
  const uniqueSenders = [...new Set(list.map((m) => m.username || 'Пользователь'))];
  const isMultipleAuthors = uniqueSenders.length > 1;

  const combinedText = list
    .filter((m) => m.text && m.text.trim() !== '')
    .map((m) => (isMultipleAuthors ? `${m.username}: ${m.text}` : m.text))
    .join('\n');

  // 2. Собираем все файлы/картинки из выделенных сообщений в один общий массив
  const combinedFiles = list.flatMap((m) => m.file_paths || m.image_paths || []);

  // 3. Берём данные первого сообщения для шапки пересылки
  const firstMsg = list[0];

  send({
    type: 'forward_message',
    target_user_id: friendId,
    is_group: isGroup,
    original_message: {
      ...firstMsg,
      text: combinedText || null,
      file_paths: combinedFiles.length > 0 ? combinedFiles : null,
      forwarded_count: list.length, // можно использовать, чтобы показать «Переслано 3 сообщения»
    },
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
          />
        )}
            {messageToForward && (
      <ForwardModal
        friends={sortedList}
        onClose={() => setMessageToForward(null)}
        onForward={handleForwardToFriend}
      />
    )}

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
          currentUserId={currentUser?.id}
          onlineUsers={onlineUsers}
          onClose={() => setSelectedGroupInfo(null)}
          onKickMember={handleKickMember}
          onDeleteGroup={handleDeleteGroup}
          onLeaveGroup={handleLeaveGroup}
        />
          )}
      </div>
    </div>
  );
}

export default Main;