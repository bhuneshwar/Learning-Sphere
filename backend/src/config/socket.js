const jwt = require('jsonwebtoken');
const User = require('../models/userModel');

// Store connected users
const connectedUsers = new Map();
// Store user socket mapping (userId -> Set of socketIds)
const userSockets = new Map();

// Socket authentication middleware
const authenticateSocket = async (socket, next) => {
  try {
    const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return next(new Error('Authentication error: Token missing'));
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id || decoded.userId).select('-password');
    
    if (!user) {
      return next(new Error('Authentication error: User not found'));
    }
    
    if (!user.isActive) {
      return next(new Error('Authentication error: User account is inactive'));
    }
    
    socket.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(new Error('Authentication error: Token expired'));
    }
    return next(new Error('Authentication error: Invalid token'));
  }
};

// Handle user connection
const handleConnection = (io, socket) => {
  const userId = socket.user._id.toString();
  
  // Add socket to connected users
  if (!userSockets.has(userId)) {
    userSockets.set(userId, new Set());
  }
  userSockets.get(userId).add(socket.id);
  
  // Store user info with socket
  connectedUsers.set(socket.id, {
    userId,
    user: socket.user,
    connectedAt: new Date(),
    rooms: new Set()
  });
  
  // Join user's personal room for direct messages
  socket.join(`user:${userId}`);
  
  // Notify others that user is online
  socket.broadcast.emit('user:online', {
    userId,
    firstName: socket.user.firstName,
    lastName: socket.user.lastName
  });
  
  console.log(`User connected: ${socket.user.firstName} ${socket.user.lastName} (${socket.id})`);
  
  // Send connection confirmation to the user
  socket.emit('connection:established', {
    message: 'Successfully connected to server',
    userId,
    onlineUsers: getOnlineUsers()
  });
  
  // Broadcast updated online users list
  io.emit('users:online', getOnlineUsers());
};

// Handle user disconnection
const handleDisconnection = (io, socket) => {
  const connectionInfo = connectedUsers.get(socket.id);
  
  if (connectionInfo) {
    const { userId, rooms } = connectionInfo;
    
    // Remove socket from user's socket set
    if (userSockets.has(userId)) {
      userSockets.get(userId).delete(socket.id);
      
      // If no more sockets for this user, remove from userSockets
      if (userSockets.get(userId).size === 0) {
        userSockets.delete(userId);
        
        // Notify others that user is offline
        socket.broadcast.emit('user:offline', { userId });
      }
    }
    
    // Leave all rooms
    rooms.forEach(room => {
      socket.leave(room);
    });
    
    connectedUsers.delete(socket.id);
    
    console.log(`User disconnected: ${connectionInfo.user.firstName} ${connectionInfo.user.lastName} (${socket.id})`);
    
    // Broadcast updated online users list
    io.emit('users:online', getOnlineUsers());
  }
};

// Get online users list
const getOnlineUsers = () => {
  const onlineUsers = [];
  userSockets.forEach((sockets, userId) => {
    if (sockets.size > 0) {
      const connectionInfo = connectedUsers.get(Array.from(sockets)[0]);
      if (connectionInfo) {
        onlineUsers.push({
          userId,
          firstName: connectionInfo.user.firstName,
          lastName: connectionInfo.user.lastName,
          profilePicture: connectionInfo.user.profilePicture
        });
      }
    }
  });
  return onlineUsers;
};

// Check if user is online
const isUserOnline = (userId) => {
  return userSockets.has(userId.toString()) && userSockets.get(userId.toString()).size > 0;
};

// Get user's socket IDs
const getUserSockets = (userId) => {
  return Array.from(userSockets.get(userId.toString()) || []);
};

// Get all connected users count
const getConnectedUsersCount = () => {
  return connectedUsers.size;
};

// Join a room
const joinRoom = (socket, roomId) => {
  socket.join(roomId);
  
  const connectionInfo = connectedUsers.get(socket.id);
  if (connectionInfo) {
    connectionInfo.rooms.add(roomId);
  }
};

// Leave a room
const leaveRoom = (socket, roomId) => {
  socket.leave(roomId);
  
  const connectionInfo = connectedUsers.get(socket.id);
  if (connectionInfo) {
    connectionInfo.rooms.delete(roomId);
  }
};

module.exports = {
  authenticateSocket,
  handleConnection,
  handleDisconnection,
  getOnlineUsers,
  isUserOnline,
  getUserSockets,
  getConnectedUsersCount,
  joinRoom,
  leaveRoom,
  connectedUsers,
  userSockets
};
