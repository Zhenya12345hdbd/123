import { useState } from 'react';
import '../main.css';
import settings from '../image/settings.png';
import userPlaceholder from '../image/photo_user.avif';
import { deleteAccount } from '../api/users';
import UserCard from './userCard';
import GroupCard from './group_card';

function Sidebar({
  onLogout,
  onlineUsers,
  currentUser,
  onClientClick,
  activeChatId,
  activeChatIsGroup,
  unreadCounts,
  friends = [],
  isLoadingFriends,
  onRemoveFriend,
  onCreateGroup,
  groups = [],
  isLoadingGroups,
  onLeaveGroup,
  onDeleteGroup,
  onOpenGroupInfo,
  onOpenProfile,
  hide,
  handleBurger,
}) {
  const [searchTerm, setSearchTerm] = useState('');

  

  const handleLogout = async () => {
    try {
      await fetch('/logout.php', { method: 'POST' });
    } catch (e) {
      console.error(e);
    }
    localStorage.removeItem('chat_user');
    localStorage.removeItem('chat_token');
    onLogout?.();
  };

  const filteredList = groups.filter((item) =>
    item.displayName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <>
      <div
        className={`burger-overlay ${hide === true ? 'burger-overlay--visible' : ''}`}
        onClick={handleBurger}
      />
      <div className="burger" onClick={handleBurger}></div>

      <div className={`main_small ${hide === true ? 'main_small_400px' : 'main_small_more_400'}`}>
        <div className="main_small_tags">
          <h1>
            Friends list <span className="tag_list">∧</span>
          </h1>
          <img src={settings} alt="Settings" />
        </div>

        <div className="user_card">
          <img
            src={currentUser.avatar_path || userPlaceholder}
            className="main_user_card"
            alt="Current User"
          />
          <div className="user_name">
            <p className="name_full">
              {currentUser.first_name} {currentUser.last_name}
            </p>
            <div className='profil'>
              <button onClick={() => onOpenProfile?.()} className="button_exit">
              Профиль
            </button>
            <button onClick={handleLogout} className="button_exit">
              Выйти
            </button>
            </div>
            
            
          </div>
        </div>

        <div className="friends">
          <div className="friends_num">
            <h1>Chats ({groups.length})</h1>
            <button onClick={onCreateGroup} className="add_group_btn">
              +
            </button>
          </div>

          <div className="search_user_div">
            <input
              type="text"
              className="search_user_input"
              placeholder="Поиск по чатам..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="list">
            {isLoadingGroups || isLoadingFriends ? (
              <p style={{ color: '#888', textAlign: 'center' }}>Загрузка...</p>
            ) : filteredList.length === 0 ? (
              <p style={{ color: '#888', textAlign: 'center', fontSize: 12 }}>
                {searchTerm ? 'Не найдено' : 'Нет чатов'}
              </p>
            ) : (
              filteredList.map((item) => {
                const isSameId = String(item.id) === String(activeChatId);
                const isActive =
                  activeChatIsGroup !== undefined
                    ? isSameId && item.isGroup === activeChatIsGroup
                    : isSameId;

                if (item.isGroup) {
                  const unreadCount = unreadCounts[`group_${item.id}`] || 0;
                  return (
                    <GroupCard
                      key={item.uniqueKey}
                      group={item}
                      isActive={isActive}
                      unreadCount={unreadCount}
                      onClientClick={onClientClick}
                      onDeleteGroup={onDeleteGroup}
                      onLeaveGroup={onLeaveGroup}
                      currentUserId={currentUser?.id}
                      onlineUsers={onlineUsers}
                      onOpenGroupInfo={onOpenGroupInfo}
                      handleBurger={handleBurger}
                    />
                  );
                }

                const isUserOnline = onlineUsers.some((id) => String(id) === String(item.id));
                const count = unreadCounts[item.id] || 0;
                return (
                  <UserCard
                    key={item.uniqueKey}
                    u={item}
                    isUserOnline={isUserOnline}
                    isActive={isActive}
                    count={count}
                    onClientClick={onClientClick}
                    onRemoveFriend={onRemoveFriend}
                    handleBurger={handleBurger}
                  />
                );
              })
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default Sidebar;
