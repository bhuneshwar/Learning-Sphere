import { io } from 'socket.io-client';
import { store } from '../store/store';
import { addNotification, updateUnreadCount } from '../store/slices/notificationSlice';
import { addMessage, updateChatRoom, setOnlineUsers, setConnected } from '../store/slices/socketSlice';

const SOCKET_URL = 'http://localhost:5000';

let socket = null;
let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 5;

export const initializeSocket = () => {
  const token = localStorage.getItem('token');
  
  if (!token) {
    console.warn('No token found, skipping socket initialization');
    return null;
  }
  
  if (socket && socket.connected) {
    return socket;
  }
  
  socket = io(SOCKET_URL, {
    auth: {
      token
    },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: MAX_RECONNECT_ATTEMPTS,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000
  });
  
  // Connection events
  socket.on('connect', () => {
    console.log('Socket connected:', socket.id);
    reconnectAttempts = 0;
    store.dispatch(setConnected(true));
  });
  
  socket.on('connection:established', (data) => {
    console.log('Connection established:', data);
    if (data.onlineUsers) {
      store.dispatch(setOnlineUsers(data.onlineUsers));
    }
  });
  
  socket.on('disconnect', (reason) => {
    console.log('Socket disconnected:', reason);
    store.dispatch(setConnected(false));
  });
  
  socket.on('connect_error', (error) => {
    console.error('Socket connection error:', error.message);
    reconnectAttempts++;
    
    if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
      console.error('Max reconnection attempts reached');
      socket.disconnect();
    }
  });
  
  socket.on('reconnect', (attemptNumber) => {
    console.log('Socket reconnected after', attemptNumber, 'attempts');
    reconnectAttempts = 0;
  });
  
  socket.on('reconnect_failed', () => {
    console.error('Socket reconnection failed');
  });
  
  // User presence events
  socket.on('users:online', (users) => {
    store.dispatch(setOnlineUsers(users));
  });
  
  socket.on('user:online', (data) => {
    // Handle individual user coming online
    const currentUsers = store.getState().socket?.onlineUsers || [];
    const updatedUsers = [...currentUsers.filter(u => u.userId !== data.userId), data];
    store.dispatch(setOnlineUsers(updatedUsers));
  });
  
  socket.on('user:offline', (data) => {
    const currentUsers = store.getState().socket?.onlineUsers || [];
    const updatedUsers = currentUsers.filter(u => u.userId !== data.userId);
    store.dispatch(setOnlineUsers(updatedUsers));
  });
  
  // Notification events
  socket.on('notification:new', (notification) => {
    store.dispatch(addNotification(notification));
    store.dispatch(updateUnreadCount(1));
  });
  
  // Chat events
  socket.on('chat:message', (data) => {
    store.dispatch(addMessage(data));
    store.dispatch(updateChatRoom({
      roomId: data.roomId,
      lastMessage: data.message,
      lastActivity: new Date()
    }));
  });
  
  socket.on('chat:message_deleted', (data) => {
    // Handle message deletion
  });
  
  socket.on('chat:user_typing', (data) => {
    // Handle typing indicator
  });
  
  // Error handling
  socket.on('error', (error) => {
    console.error('Socket error:', error);
  });
  
  return socket;
};

export const getSocket = () => {
  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
    store.dispatch(setConnected(false));
  }
};

export const joinCourseProgress = (courseId) => {
  if (socket && socket.connected) {
    socket.emit('progress:join_course', { courseId });
  }
};

export const updateProgress = (data) => {
  if (socket && socket.connected) {
    socket.emit('progress:update', data);
  }
};

export const completeLesson = (data) => {
  if (socket && socket.connected) {
    socket.emit('progress:complete_lesson', data);
  }
};

export const joinChatRoom = (roomId) => {
  if (socket && socket.connected) {
    socket.emit('chat:join', { roomId });
  }
};

export const leaveChatRoom = (roomId) => {
  if (socket && socket.connected) {
    socket.emit('chat:leave', { roomId });
  }
};

export const sendChatMessage = (data) => {
  if (socket && socket.connected) {
    socket.emit('chat:message', data);
  }
};

export const startDirectChat = (recipientId) => {
  if (socket && socket.connected) {
    socket.emit('chat:start_direct', { recipientId });
  }
};

export const markChatTyping = (roomId, isTyping) => {
  if (socket && socket.connected) {
    socket.emit('chat:typing', { roomId, isTyping });
  }
};

export const getNotifications = (options = {}) => {
  if (socket && socket.connected) {
    socket.emit('notifications:get', options);
  }
};

export const markNotificationRead = (notificationId) => {
  if (socket && socket.connected) {
    socket.emit('notification:mark_read', { notificationId });
  }
};

export const markAllNotificationsRead = () => {
  if (socket && socket.connected) {
    socket.emit('notifications:mark_all_read');
  }
};

export const isSocketConnected = () => {
  return socket && socket.connected;
};

export default {
  initializeSocket,
  getSocket,
  disconnectSocket,
  joinCourseProgress,
  updateProgress,
  completeLesson,
  joinChatRoom,
  leaveChatRoom,
  sendChatMessage,
  startDirectChat,
  markChatTyping,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  isSocketConnected
};
