import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { setMessages, addMessage, setTypingUser } from '../../store/slices/chatSlice';
import { 
  joinChatRoom, 
  leaveChatRoom, 
  sendChatMessage, 
  markChatTyping,
  getSocket 
} from '../../services/socketService';
import api from '../../services/apiConfig';
import './ChatWindow.css';

const ChatWindow = ({ roomId, recipient, onClose }) => {
  const dispatch = useDispatch();
  const { user } = useSelector(state => state.auth);
  const { messages, typingUsers } = useSelector(state => state.chat);
  const { connected } = useSelector(state => state.socket);
  
  const [newMessage, setNewMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const inputRef = useRef(null);

  const roomMessages = messages[roomId] || [];
  const roomTypingUsers = typingUsers[roomId] || [];

  useEffect(() => {
    if (roomId && connected) {
      loadMessages();
      joinChatRoom(roomId);
    }

    return () => {
      if (roomId) {
        leaveChatRoom(roomId);
      }
    };
  }, [roomId, connected]);

  useEffect(() => {
    scrollToBottom();
  }, [roomMessages]);

  // Listen for new messages via socket
  useEffect(() => {
    const socket = getSocket();
    if (socket) {
      socket.on('chat:message', (data) => {
        if (data.roomId === roomId) {
          dispatch(addMessage(data));
        }
      });

      socket.on('chat:user_typing', (data) => {
        if (data.roomId === roomId) {
          dispatch(setTypingUser({
            roomId,
            userId: data.userId,
            isTyping: data.isTyping,
            firstName: data.firstName
          }));
        }
      });
    }
  }, [roomId, dispatch]);

  const loadMessages = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/chat/${roomId}/messages`);
      dispatch(setMessages({ roomId, messages: response.data }));
    } catch (error) {
      console.error('Error loading messages:', error);
    } finally {
      setLoading(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleTyping = useCallback(() => {
    if (!isTyping) {
      setIsTyping(true);
      markChatTyping(roomId, true);
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      markChatTyping(roomId, false);
    }, 3000);
  }, [isTyping, roomId]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    
    if (!newMessage.trim() || sending) return;

    const messageContent = newMessage.trim();
    setNewMessage('');
    setSending(true);

    // Clear typing indicator
    if (isTyping) {
      setIsTyping(false);
      markChatTyping(roomId, false);
    }

    try {
      // Send via socket for real-time
      sendChatMessage({
        roomId,
        content: messageContent,
        type: 'text'
      });

      // Also save via API for persistence
      await api.post(`/chat/${roomId}/messages`, {
        content: messageContent,
        type: 'text'
      });
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setSending(false);
    }
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (timestamp) => {
    const date = new Date(timestamp);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    }
    return date.toLocaleDateString();
  };

  const groupMessagesByDate = (msgs) => {
    const groups = {};
    msgs.forEach(msg => {
      const date = formatDate(msg.createdAt);
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(msg);
    });
    return groups;
  };

  const messageGroups = groupMessagesByDate(roomMessages);

  return (
    <div className="chat-window">
      {/* Header */}
      <div className="chat-header">
        <div className="chat-recipient-info">
          <div className="recipient-avatar">
            {recipient?.profilePicture ? (
              <img src={recipient.profilePicture} alt={recipient.firstName} />
            ) : (
              <span>{recipient?.firstName?.charAt(0) || '?'}</span>
            )}
          </div>
          <div className="recipient-details">
            <h4>{recipient?.firstName} {recipient?.lastName}</h4>
            <span className={`status ${connected ? 'online' : 'offline'}`}>
              {connected ? 'Online' : 'Offline'}
            </span>
          </div>
        </div>
        <button className="close-chat-btn" onClick={onClose}>×</button>
      </div>

      {/* Messages */}
      <div className="chat-messages">
        {loading ? (
          <div className="chat-loading">
            <div className="loading-spinner"></div>
            <p>Loading messages...</p>
          </div>
        ) : (
          <>
            {Object.entries(messageGroups).map(([date, msgs]) => (
              <div key={date}>
                <div className="message-date-divider">
                  <span>{date}</span>
                </div>
                {msgs.map((message, index) => {
                  const isOwn = message.senderId?._id === user?._id || 
                               message.senderId === user?._id;
                  
                  return (
                    <div 
                      key={message._id || index}
                      className={`message ${isOwn ? 'own' : 'other'}`}
                    >
                      {!isOwn && (
                        <div className="message-avatar">
                          {message.senderId?.profilePicture ? (
                            <img src={message.senderId.profilePicture} alt="" />
                          ) : (
                            <span>{message.senderId?.firstName?.charAt(0) || '?'}</span>
                          )}
                        </div>
                      )}
                      <div className="message-content">
                        <div className="message-bubble">
                          {message.content}
                        </div>
                        <span className="message-time">
                          {formatTime(message.createdAt)}
                          {isOwn && message.edited && <span className="edited"> (edited)</span>}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
            
            {/* Typing indicator */}
            {roomTypingUsers.length > 0 && (
              <div className="typing-indicator">
                <span>{roomTypingUsers.map(u => u.firstName).join(', ')} typing...</span>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Input */}
      <form className="chat-input-form" onSubmit={handleSendMessage}>
        <input
          ref={inputRef}
          type="text"
          value={newMessage}
          onChange={(e) => {
            setNewMessage(e.target.value);
            handleTyping();
          }}
          placeholder={connected ? "Type a message..." : "Disconnected..."}
          disabled={!connected || sending}
          className="chat-input"
        />
        <button 
          type="submit" 
          className="send-btn"
          disabled={!newMessage.trim() || !connected || sending}
        >
          <span>➤</span>
        </button>
      </form>
    </div>
  );
};

export default ChatWindow;
