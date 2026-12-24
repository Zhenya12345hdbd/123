import React, { useEffect, useState } from 'react';
import userPlaceholder from '../image/photo_user.avif';
import { API } from '../../config';
import { request } from '../api/request';
import '../main.css';
import delet from '../image/delete.png'
import ConfirmModal from './ConfirmModal';
function GroupInfoModal({
  group,
  currentUserId,
  friends = [],
  onlineUsers = [],
  onClose,
  onKickMember,
  onAddMembers,
  onDeleteGroup,
  onLeaveGroup,
}) {
  const [members, setMembers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddingMode, setIsAddingMode] = useState(false);
  const [selectedToAdd, setSelectedToAdd] = useState([]);
  const [confirmAction, setConfirmAction] = useState(null);

  const isCreator = String(group?.creator_id) === String(currentUserId);

  useEffect(() => {
    if (!group?.id) return;
    let cancelled = false;

    (async () => {
      setIsLoading(true);
      try {
        const data = await request(`${API.base}/get_room_members.php?room_id=${group.id}`);
        if (!cancelled && Array.isArray(data)) {
          setMembers(data);
        }
      } catch (err) {
        console.error('Ошибка загрузки участников группы:', err);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [group?.id]);

  if (!group) return null;

  // Друзья, которых ещё нет в этой группе
  const memberIdsSet = new Set(members.map((m) => String(m.id)));
  const availableFriends = friends.filter((f) => !memberIdsSet.has(String(f.id)));

  const toggleFriendToAdd = (friendId) => {
    setSelectedToAdd((prev) =>
      prev.includes(friendId) ? prev.filter((id) => id !== friendId) : [...prev, friendId]
    );
  };

  const handleConfirmAdd = () => {
    if (selectedToAdd.length === 0) return;
    onAddMembers?.(group.id, selectedToAdd);

    // Мгновенно добавляем выбранных друзей в список участников модалки
    const addedUsers = availableFriends.filter((f) => selectedToAdd.includes(f.id));
    setMembers((prev) => [...prev, ...addedUsers]);

    setSelectedToAdd([]);
    setIsAddingMode(false);
  };

  const handleKick = (member) => {
    setConfirmAction({
      title: 'Исключение из группы',
      message: `Вы действительно хотите удалить ${member.first_name} ${member.last_name} из группы?`,
      confirmText: 'Удалить',
      onConfirm: () => {
        onKickMember?.(group.id, member.id);
        setMembers((prev) => prev.filter((m) => String(m.id) !== String(member.id)));
      },
    });
  };

  const handleDelete = () => {
    setConfirmAction({
      title: 'Удаление группы',
      message: `Удалить группу "${group.name}" для всех участников?`,
      confirmText: 'Удалить',
      onConfirm: () => {
        onDeleteGroup?.(group.id);
        onClose();
      },
    });
  };

  const handleLeave = () => {
    setConfirmAction({
      title: 'Выход из группы',
      message: `Вы действительно хотите выйти из группы "${group.name}"?`,
      confirmText: 'Выйти',
      onConfirm: () => {
        onLeaveGroup?.(group.id);
        onClose();
      },
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="forward-modal" onClick={(e) => e.stopPropagation()}>
        <div className="forward-header">
          <h3>{isAddingMode ? 'Добавить участников' : group.name}</h3>
          <button onClick={onClose} className="close-btn">✕</button>
        </div>

        {isAddingMode ? (
          /* === РЕЖИМ ВЫБОРА НОВЫХ ДРУЗЕЙ === */
          <>
            <div className="forward-list">
              {availableFriends.length === 0 ? (
                <p style={{ color: '#888', textAlign: 'center', padding: '15px 0' }}>
                  Все ваши друзья уже в этой группе
                </p>
              ) : (
                availableFriends.map((f) => (
                  <div
                    key={f.id}
                    className={`forward-item ${selectedToAdd.includes(f.id) ? 'selected' : ''}`}
                    onClick={() => toggleFriendToAdd(f.id)}
                  >
                    <div className="forward-item-img-name">
                      <img
                        src={f.avatar_path || userPlaceholder}
                        className="forward-item-img-create"
                        alt="avatar"
                      />
                      <span>{f.first_name} {f.last_name}</span>
                    </div>
                    <input
                      type="checkbox"
                      className="checkbox"
                      checked={selectedToAdd.includes(f.id)}
                      readOnly
                    />
                  </div>
                ))
              )}
            </div>

            <div className='two_buttons'>
              <button
                type="button"
                onClick={() => {
                  setIsAddingMode(false);
                  setSelectedToAdd([]);
                }}
               className='button_exit'
              >
                Назад
              </button>
              <button
                type="button"
                disabled={selectedToAdd.length === 0}
                onClick={handleConfirmAdd}
                className='button_exit'
              
              >
                Пригласить ({selectedToAdd.length})
              </button>
            </div>
          </>
        ) : (
          /* === ОБЫЧНЫЙ РЕЖИМ СПИСКА УЧАСТНИКОВ === */
          <>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '10px',
              }}
            >
              <span style={{ color: '#888', fontSize: '13px' }}>
                Участники ({isLoading ? '...' : members.length})
              </span>
            </div>

            <div className="forward-list">
              {isLoading ? (
                <p style={{ color: '#888', textAlign: 'center' }}>Загрузка участников...</p>
              ) : members.length === 0 ? (
                <p style={{ color: '#888', textAlign: 'center' }}>Нет участников</p>
              ) : (
                members.map((member) => {
                  const isMe = String(member.id) === String(currentUserId);
                  const isMemberCreator = String(member.id) === String(group.creator_id);
                  const isOnline = onlineUsers.some((id) => String(id) === String(member.id));

                  return (
                    <div key={member.id} className="forward-item" style={{ cursor: 'default' }}>
                      <div className="forward-item-img-name">
                        <div style={{ position: 'relative', display: 'inline-flex' }}>
                          <img
                            src={member.avatar_path || userPlaceholder}
                            className="forward-item-img-create"
                            alt="avatar"
                          />
                          <span
                            className={`tochka ${isOnline ? 'online' : 'offline'}`}
                            style={{ position: 'absolute', bottom: 0, right: 0 }}
                          />
                        </div>
                        <div>
                          <span>
                            {member.first_name} {member.last_name} {isMe && '(Вы)'}
                          </span>
                          {isMemberCreator && (
                            <div style={{ fontSize: '11px', color: '#4ea4f6' }}>Создатель</div>
                          )}
                        </div>
                      </div>

                      {isCreator && !isMe && (
                       
                          <div className='delete'>
                        <img 
                        className='delete_img'
                          src={delet} 
                          alt="delete" 
                          onClick={() => handleKick(member)}
                        />
                          </div>
           
                       
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <div>
              {isCreator ? (
                <div className='add_delete'>
                  <button
                      type="button"
                      onClick={() => setIsAddingMode(true)}
                     className='button_delete_account width blue'
                    >
                      + Добавить участников
                    </button>
                    <button
                      type="button"
                      onClick={handleDelete}
                      className='button_delete_account width'
                      
                    >
                      Удалить группу
                    </button>
                    
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleLeave}
                  className='button_exit'
                
                >
                  Выйти из группы
                </button>
              )}
            </div>
          </>
        )}
        <ConfirmModal
        isOpen={Boolean(confirmAction)}
        title={confirmAction?.title || ''}
        message={confirmAction?.message || ''}
        confirmText={confirmAction?.confirmText || 'Подтвердить'}
        cancelText="Отмена"
        onConfirm={() => {
          confirmAction?.onConfirm?.();
          setConfirmAction(null);
        }}
        onClose={() => setConfirmAction(null)}
      />
      </div>
    </div>
  );
}

export default GroupInfoModal;
