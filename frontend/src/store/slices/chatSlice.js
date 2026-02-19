import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  rooms: [],
  currentRoom: null,
  messages: {},
  typingUsers: {},
  unreadCounts: {},
  loading: false,
  error: null
};

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setRooms: (state, action) => {
      state.rooms = action.payload;
    },
    addRoom: (state, action) => {
      const exists = state.rooms.find(r => r._id === action.payload._id);
      if (!exists) {
        state.rooms.unshift(action.payload);
      }
    },
    updateRoom: (state, action) => {
      const index = state.rooms.findIndex(r => r._id === action.payload._id);
      if (index !== -1) {
        state.rooms[index] = { ...state.rooms[index], ...action.payload };
      }
    },
    setCurrentRoom: (state, action) => {
      state.currentRoom = action.payload;
    },
    setMessages: (state, action) => {
      const { roomId, messages } = action.payload;
      state.messages[roomId] = messages;
    },
    addMessage: (state, action) => {
      const { roomId, message } = action.payload;
      if (!state.messages[roomId]) {
        state.messages[roomId] = [];
      }
      // Check for duplicate
      const exists = state.messages[roomId].find(m => m._id === message._id);
      if (!exists) {
        state.messages[roomId].push(message);
      }
    },
    prependMessages: (state, action) => {
      const { roomId, messages } = action.payload;
      if (!state.messages[roomId]) {
        state.messages[roomId] = [];
      }
      state.messages[roomId] = [...messages, ...state.messages[roomId]];
    },
    updateMessage: (state, action) => {
      const { roomId, messageId, updates } = action.payload;
      if (state.messages[roomId]) {
        const index = state.messages[roomId].findIndex(m => m._id === messageId);
        if (index !== -1) {
          state.messages[roomId][index] = { ...state.messages[roomId][index], ...updates };
        }
      }
    },
    removeMessage: (state, action) => {
      const { roomId, messageId } = action.payload;
      if (state.messages[roomId]) {
        state.messages[roomId] = state.messages[roomId].filter(m => m._id !== messageId);
      }
    },
    setTypingUser: (state, action) => {
      const { roomId, userId, isTyping, firstName } = action.payload;
      if (!state.typingUsers[roomId]) {
        state.typingUsers[roomId] = [];
      }
      if (isTyping) {
        const exists = state.typingUsers[roomId].find(u => u.userId === userId);
        if (!exists) {
          state.typingUsers[roomId].push({ userId, firstName });
        }
      } else {
        state.typingUsers[roomId] = state.typingUsers[roomId].filter(u => u.userId !== userId);
      }
    },
    setUnreadCount: (state, action) => {
      const { roomId, count } = action.payload;
      state.unreadCounts[roomId] = count;
    },
    incrementUnread: (state, action) => {
      const roomId = action.payload;
      state.unreadCounts[roomId] = (state.unreadCounts[roomId] || 0) + 1;
    },
    clearUnread: (state, action) => {
      const roomId = action.payload;
      state.unreadCounts[roomId] = 0;
    },
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
      state.loading = false;
    },
    clearChat: (state) => {
      state.rooms = [];
      state.currentRoom = null;
      state.messages = {};
      state.typingUsers = {};
      state.unreadCounts = {};
    }
  }
});

export const {
  setRooms,
  addRoom,
  updateRoom,
  setCurrentRoom,
  setMessages,
  addMessage,
  prependMessages,
  updateMessage,
  removeMessage,
  setTypingUser,
  setUnreadCount,
  incrementUnread,
  clearUnread,
  setLoading,
  setError,
  clearChat
} = chatSlice.actions;

export default chatSlice.reducer;
