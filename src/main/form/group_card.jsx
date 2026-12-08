import userPlaceholder from '../image/photo_user.avif';
import settings from '../image/settings.png';

function GroupCard({
  group,
  isActive,
  unreadCount,
  onClientClick,
  onOpenGroupInfo,
  currentUserId,
  onlineUsers = [],
  handleBurger,
}) {
  if (!group) return null;

  const avatars = Array.isArray(group.member_avatars)
    ? group.member_avatars.slice(0, 4)
    : [];

  const onlineSet = new Set(onlineUsers.map(String));
  const isAnyoneOnline = Boolean(
    group?.member_ids?.some(
      (id) => String(id) !== String(currentUserId) && onlineSet.has(String(id))
    )
  );

  return (
    <div
      onClick={() => onClientClick(group.id, group.name, true)}
      className={`user_page ${isActive ? 'user_page_active' : ''}`}
    >
      <div className={`tochka ${isAnyoneOnline ? 'online' : 'offline'}`} />

      {/* Иконка группы (аватарки участников) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="group_avatar"
        title="Удерживайте, чтобы посмотреть участников"
      >
        {avatars.length > 0 ? (
          avatars.map((avatarPath, index) => (
            <img
              className="group_avatar_item"
              key={index}
              src={avatarPath || userPlaceholder}
              alt=""
            />
          ))
        ) : (
          <img src={userPlaceholder} alt="" className="group_mini_avatar" />
        )}
      </div>

      <div className="user_info group">
        <p className="name_full" onClick={handleBurger}>{group.name}</p>
        
        {/* Кнопка настроек (из удаленной версии) */}
        <div className='delete'>
            <img 
              src={settings} 
              className='delete_img' 
              onClick={(e) => {
                e.stopPropagation(); // Чтобы не открывался чат
                if (onOpenGroupInfo) onOpenGroupInfo(group);
              }} 
              alt="settings"
            />
        </div>

        <div className="entered_message">{unreadCount > 0 ? unreadCount : ''}</div>
      </div>
    </div>
  );
}

export default GroupCard;