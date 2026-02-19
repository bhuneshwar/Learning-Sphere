const { Server } = require('socket.io');
const {
  authenticateSocket,
  handleConnection,
  handleDisconnection
} = require('./socket');
const { registerChatEvents } = require('../services/chatSocketService');
const { registerNotificationEvents } = require('../services/notificationSocketService');
const { registerProgressEvents } = require('../services/progressSocketService');

let io = null;

const initializeSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
      methods: ['GET', 'POST'],
      credentials: true,
      allowedHeaders: ['Authorization']
    },
    pingTimeout: 60000,
    pingInterval: 25000,
    connectTimeout: 45000,
    maxHttpBufferSize: 1e7 // 10MB
  });
  
  // Authentication middleware
  io.use(authenticateSocket);
  
  // Connection handler
  io.on('connection', (socket) => {
    handleConnection(io, socket);
    
    // Register event handlers
    registerChatEvents(io, socket);
    registerNotificationEvents(io, socket);
    registerProgressEvents(io, socket);
    
    // Generic disconnect handler
    socket.on('disconnect', (reason) => {
      console.log(`Socket disconnected: ${socket.id}, reason: ${reason}`);
      handleDisconnection(io, socket);
    });
    
    // Error handler
    socket.on('error', (error) => {
      console.error(`Socket error for ${socket.id}:`, error);
    });
    
    // Reconnect handler
    socket.on('reconnect', (attemptNumber) => {
      console.log(`Socket reconnected: ${socket.id}, attempt: ${attemptNumber}`);
    });
    
    // Ping for connection health
    socket.on('ping', () => {
      socket.emit('pong');
    });
  });
  
  return io;
};

const getIO = () => {
  if (!io) {
    throw new Error('Socket.io not initialized');
  }
  return io;
};

module.exports = {
  initializeSocket,
  getIO
};
