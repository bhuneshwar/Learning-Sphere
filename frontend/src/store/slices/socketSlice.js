import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  connected: false,
  onlineUsers: [],
  currentRoom: null,
  roomMessages: {},
  typingUsers: [],
  connectionError: null,
  reconnecting: false
};

const socketSlice = createSlice({
  name: 'socket',
  initialState,
  reducers: {
    setConnected: (state, action) => {
      state.connected = action.payload;
      if (action.payload) {
        state.connectionError = null;
        state.reconnecting = false;
      }
    },
    setOnlineUsers: (state, action) => {
      state.onlineUsers = action.payload;
    },
    addOnlineUser: (state, action) => {
      const exists = state.onlineUsers.find(u => u.userId === action.payload.userId);
      if (!exists) {
        state.onlineUsers.push(action.payload);
      }
    },
    removeOnlineUser: (state, action) => {
      state.onlineUsers = state.onlineUsers.filter(u => u.userId !== action.payload);
    },
    setCurrentRoom: (state, action) => {
      state.currentRoom = action.payload;
    },
    setRoomMessages: (state, action) => {
      const { roomId, messages } = action.payload;
      state.roomMessages[roomId] = messages;
    },
    addMessage: (state, action) => {
      const { roomId, message } = action.payload;
      if (!state.roomMessages[roomId]) {
        state.roomMessages[roomId] = [];
      }
      const exists = state.roomMessages[roomId].find(m => m._id === message._id);
      if (!exists) {
        state.roomMessages[roomId].push(message);
      }
    },
    setTypingUsers: (state, action) => {
      state.typingUsers = action.payload;
    },
    addTypingUser: (state, action) => {
      const exists = state.typingUsers.find(u => u.userId === action.payload.userId);
      if (!exists) {
        state.typingUsers.push(action.payload);
      }
    },
    removeTypingUser: (state, action) => {
      state.typingUsers = state.typingUsers.filter(u => u.userId !== action.payload);
    },
    updateChatRoom: (state, action) => {
      // This is used to update room metadata when new message arrives
    },
    setConnectionError: (state, action) => {
      state.connectionError = action.payload;
    },
    setReconnecting: (state, action) => {
      state.reconnecting = action.payload;
    },
    clearSocketState: (state) => {
      state.connected = false;
      state.onlineUsers = [];
      state.currentRoom = null;
      state.roomMessages = {};
      state.typingUsers = [];
      state.connectionError = null;
      state.reconnecting = false;
    }
  }
});

export const {
  setConnected,
  setOnlineUsers,
  addOnlineUser,
  removeOnlineUser,
  setCurrentRoom,
  setRoomMessages,
  addMessage,
  setTypingUsers,
  addTypingUser,
  removeTypingUser,
  updateChatRoom,
  setConnectionError,
  setReconnecting,
  clearSocketState
} = socketSlice.actions;

export default socketSlice.reducer;
