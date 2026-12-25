import img_profil from '../image/photo_user.avif';
import './request.css';

function Request({
  friendRequests = [],
  friends = [],
  groups = [],
  unreadCounts = {},
  onSelectFriend,
  handleBurger,
  onSelectRequest,
}) {
  // 1. Друзья с непрочитанными сообщениями
  const unreadFriends = friends
    .filter((friend) => (Number(unreadCounts[String(friend.id)]) || 0) > 0)
    .map((friend) => ({
      uniqueKey: `user_${friend.id}`,
      id: friend.id,
      isGroup: false,
      title: `${friend.first_name} ${friend.last_name}`,
      avatar: friend.avatar_path || img_profil,
      unreadCount: Number(unreadCounts[String(friend.id)]),
    }));

  // 2. Группы с непрочитанными сообщениями
  const unreadGroups = groups
    .filter((g) => (Number(unreadCounts[`group_${g.id}`]) || 0) > 0)
    .map((g) => ({
      uniqueKey: `group_${g.id}`,
      id: g.id,
      isGroup: true,
      title: g.name,
      avatars: Array.isArray(g.member_avatars) ? g.member_avatars.slice(0, 4) : [],
      unreadCount: Number(unreadCounts[`group_${g.id}`]),
    }));

  const incomingChats = [...unreadFriends, ...unreadGroups];

  return (
    <div className="request_visible">
      {friendRequests.length > 0 || incomingChats.length > 0 ? (
        <div className="request">
          {friendRequests.length > 0 && (
            <div className="request_fruends_1">
              <h2 className="text">Заявки в друзья</h2>
              <div className="request_fruends">
                {friendRequests.map((req, idx) => (
                  <div
                    key={`${req.request_id || 'req'}_${idx}`}
                    className="request_item"
                    title={req.sender_name}
                    onClick={() => (onSelectRequest ? onSelectRequest(req) : handleBurger?.())}
                  >
                    <img
                      src={req.sender_avatar || img_profil}
                      className="request_img_profil"
                      alt={req.sender_name}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {incomingChats.length > 0 && (
            <div className="incoming_message_1">
              <h2 className="text">Входящие сообщения</h2>
              <div className="incoming_message">
                {incomingChats.map((chat) => (
                  <div
                    key={chat.uniqueKey}
                    className={`request_item ${chat.isGroup ? 'background_chat_promo' : ''}`}
                    title={`${chat.title} (${chat.unreadCount})`}
                    onClick={() =>
                      chat.isGroup
                        ? onSelectFriend?.(chat.id, chat.title, true)
                        : onSelectFriend?.(chat.id, chat.title)
                    }
                    style={{ position: 'relative', cursor: 'pointer' }}
                  >
                    {chat.isGroup ? (
                      <div className="group_avatar promo">
                        {chat.avatars.length > 0 ? (
                          chat.avatars.map((avatarPath, index) => (
                            <img
                              key={index}
                              src={avatarPath || img_profil}
                              className="group_avatar_item promo_img"
                              alt=""
                            />
                          ))
                        ) : (
                          <img
                            src={img_profil}
                            className="request_img_profil"
                            alt={chat.title}
                          />
                        )}
                      </div>
                    ) : (
                      <img
                        src={chat.avatar}
                        className="request_img_profil"
                        alt={chat.title}
                      />
                    )}

                    <span className="request_badge">{chat.unreadCount}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <h1 className="text">Нет оповещений</h1>
      )}
    </div>
  );
}

export default Request;
