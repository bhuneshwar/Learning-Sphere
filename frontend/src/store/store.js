import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice';
import notificationReducer from './slices/notificationSlice';
import chatReducer from './slices/chatSlice';
import socketReducer from './slices/socketSlice';

const store = configureStore({
  reducer: {
    auth: authReducer,
    notifications: notificationReducer,
    chat: chatReducer,
    socket: socketReducer
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        // Ignore these action types for serialization
        ignoredActions: ['socket/setOnlineUsers', 'chat/setMessages'],
      },
    }),
});

export { store };
export default store;
