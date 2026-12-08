import userPlaceholder from '../image/photo_user.avif';
import delet from '../image/delete.png';
import { useLongPress } from '../hooks/useLongPress';
import ConfirmModal from './ConfirmModal';
import { useState } from 'react';

function UserCard({ 
  u, 
  isUserOnline, 
  isActive, 
  count, 
  onClientClick, 
  onRemoveFriend,
  handleBurger
}) {
  const [friendToDelete, setFriendToDelete] = useState(null);
  // Хук вызывается внутри компонента для каждого друга отдельно
  const longPressProps = useLongPress(
    () => {
      // Долгое нажатие (удаление)
      if (window.confirm(`Это ${u.first_name} ${u.last_name}`)) {
       
      }
    },
    () => {
      // Обычный клик (открыть чат)
      onClientClick(u.id, `${u.first_name} ${u.last_name}`);
      

    },
    { delay: 600 }
  );

  return (
    <div className={`user_page ${isActive ? 'user_page_active' : ''}`}>
      <div className={`tochka ${isUserOnline ? 'online' : 'offline'}`} />
      
      <img 
        src={u.avatar_path || userPlaceholder} 
        className="photo_user" 
        alt={u.first_name} 
        {...longPressProps} 
      />
      
      <div className="user_info">
        <p className="name_full" onClick={() => { onClientClick(u.id, `${u.first_name} ${u.last_name}`); handleBurger();
  }}>
          {u.first_name} {u.last_name}
        </p>
        
        <div className='delete'>
          <img
          className='delete_img'
            src={delet}
            onClick={(e) => {
              e.stopPropagation();
              setFriendToDelete(u); // сохраняем объект друга и открываем модалку
            }}
            alt="delete"
          />
        </div>
        <div className="entered_message">{count > 0 ? count : ''}</div>
      </div>
      <ConfirmModal
          isOpen={Boolean(friendToDelete)}
          title="Удаление из друзей"
          message={
            friendToDelete
              ? `Вы действительно хотите удалить ${friendToDelete.first_name} ${friendToDelete.last_name} из списка друзей?`
              : ''
          }
          confirmText="Удалить"
          cancelText="Отмена"
          onConfirm={() => {
            if (friendToDelete && onRemoveFriend) {
              onRemoveFriend(friendToDelete.id);
            }
          }}
          onClose={() => setFriendToDelete(null)}
        />

    </div>
  );
}

export default UserCard;