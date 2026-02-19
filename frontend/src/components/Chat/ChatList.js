import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { setRooms } from '../../store/slices/chatSlice';
import api from '../../services/apiConfig';
import { getSocket } from '../../services/socketService';
import './ChatList.css';

const ChatList = ({ onSelectChat, selectedRoomId }) => {
  const dispatch = useDispatch();
  const { user } = useSelector(state => state.auth);
  const { rooms } = useSelector(state => state.chat);
  const { onlineUsers } = useSelector(state => state.socket);
  
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadChatRooms();
    
    const socket = getSocket();
    if (socket) {
      socket.on('chat:rooms', (roomsData) => {
        dispatch(setRooms(roomsData));
      });
      
      socket.on('chat:room_created', (room) => {
        dispatch(setRooms([room, ...rooms]));
      });
    }
  }, []);

  const loadChatRooms = async () => {
    try {
      setLoading(true);
      const response = await api.get('/chat/rooms');
      dispatch(setRooms(response.data));
    } catch (error) {
      console.error('Error loading chat rooms:', error);
    } finally {
      setLoading(false);
    }
  };

  const getOtherParticipant = (room) => {
    if (room.type !== 'direct') return null;
    return room.participants.find(p => p.userId._id !== user?._id)?.userId;
  };

  const isUserOnline = (userId) => {
    return onlineUsers.some(u => u.userId === userId);
  };

  const formatLastActivity = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m`;
    if (hours < 24) return `${hours}h`;
    if (days < 7) return `${days}d`;
    return date.toLocaleDateString();
  };

  const getLastMessagePreview = (room) => {
    if (!room.lastMessage) return 'No messages yet';
    const content = room.lastMessage.content || '';
    return content.length > 30 ? content.substring(0, 30) + '...' : content;
  };

  const filteredRooms = rooms.filter(room => {
    if (!searchQuery) return true;
    const participant = getOtherParticipant(room);
    const name = `${participant?.firstName || ''} ${participant?.lastName || ''}`.toLowerCase();
    return name.includes(searchQuery.toLowerCase());
  });

  return (
    <div className="chat-list">
      <div className="chat-list-header">
        <h3>Messages</h3>
        <button className="new-chat-btn" title="New Chat">
          +
        </button>
      </div>
      
      <div className="chat-search">
        <input
          type="text"
          placeholder="Search conversations..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>
      
      <div className="chat-rooms">
        {loading ? (
          <div className="loading-state">
            <div className="loading-spinner"></div>
          </div>
        ) : filteredRooms.length === 0 ? (
          <div className="empty-state">
            <p>No conversations yet</p>
            <span>Start a new chat to connect with others</span>
          </div>
        ) : (
          filteredRooms.map((room) => {
            const participant = getOtherParticipant(room);
            const isSelected = room._id === selectedRoomId;
            const online = participant && isUserOnline(participant._id);
            
            return (
              <div
                key={room._id}
                className={`chat-room-item ${isSelected ? 'selected' : ''}`}
                onClick={() => onSelectChat(room)}
              >
                <div className="room-avatar">
                  {participant?.profilePicture ? (
                    <img src={participant.profilePicture} alt="" />
                  ) : (
                    <span>{participant?.firstName?.charAt(0) || '?'}</span>
                  )}
                  {online && <span className="online-indicator"></span>}
                </div>
                
                <div className="room-info">
                  <div className="room-top-row">
                    <span className="room-name">
                      {room.type === 'direct' 
                        ? `${participant?.firstName || 'Unknown'} ${participant?.lastName || ''}`
                        : room.name || 'Group Chat'}
                    </span>
                    <span className="room-time">
                      {room.lastActivity && formatLastActivity(room.lastActivity)}
                    </span>
                  </div>
                  <div className="room-bottom-row">
                    <span className="last-message">
                      {getLastMessagePreview(room)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default ChatList;
