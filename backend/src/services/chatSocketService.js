const { ChatMessage, ChatRoom } = require('../models/chatModel');
const Notification = require('../models/notificationModel');
const { isUserOnline, getUserSockets, joinRoom, leaveRoom } = require('../config/socket');

// Rate limiting for messages
const messageRateLimit = new Map();
const RATE_LIMIT_WINDOW = 60000; // 1 minute
const RATE_LIMIT_MAX = 30; // Max messages per minute

const checkRateLimit = (userId) => {
  const now = Date.now();
  const userLimit = messageRateLimit.get(userId) || { count: 0, resetAt: now + RATE_LIMIT_WINDOW };
  
  if (now > userLimit.resetAt) {
    userLimit.count = 0;
    userLimit.resetAt = now + RATE_LIMIT_WINDOW;
  }
  
  userLimit.count++;
  messageRateLimit.set(userId, userLimit);
  
  return userLimit.count <= RATE_LIMIT_MAX;
};

const registerChatEvents = (io, socket) => {
  // Join a chat room
  socket.on('chat:join', async (data) => {
    try {
      const { roomId } = data;
      const userId = socket.user._id;
      
      // Verify user is a participant in this room
      const room = await ChatRoom.findOne({
        _id: roomId,
        'participants.userId': userId
      });
      
      if (!room) {
        return socket.emit('error', { message: 'Room not found or access denied' });
      }
      
      joinRoom(socket, `room:${roomId}`);
      
      // Update last read timestamp
      await room.updateLastRead(userId);
      
      // Get recent messages
      const messages = await ChatMessage.find({ roomId, deleted: false })
        .sort({ createdAt: -1 })
        .limit(50)
        .populate('senderId', 'firstName lastName profilePicture')
        .populate('replyTo');
      
      socket.emit('chat:history', {
        roomId,
        messages: messages.reverse(),
        participants: room.participants
      });
      
      // Notify room that user has joined
      socket.to(`room:${roomId}`).emit('chat:user_joined', {
        userId,
        firstName: socket.user.firstName,
        lastName: socket.user.lastName,
        timestamp: new Date()
      });
      
    } catch (error) {
      console.error('Error joining chat room:', error);
      socket.emit('error', { message: 'Failed to join chat room' });
    }
  });
  
  // Leave a chat room
  socket.on('chat:leave', (data) => {
    const { roomId } = data;
    leaveRoom(socket, `room:${roomId}`);
    
    socket.to(`room:${roomId}`).emit('chat:user_left', {
      userId: socket.user._id,
      firstName: socket.user.firstName,
      timestamp: new Date()
    });
  });
  
  // Send a message
  socket.on('chat:message', async (data) => {
    try {
      const { roomId, content, type = 'text', fileUrl, fileName, replyTo } = data;
      const userId = socket.user._id;
      
      // Rate limit check
      if (!checkRateLimit(userId.toString())) {
        return socket.emit('error', { message: 'Rate limit exceeded. Please slow down.' });
      }
      
      // Verify room access
      const room = await ChatRoom.findOne({
        _id: roomId,
        'participants.userId': userId
      });
      
      if (!room) {
        return socket.emit('error', { message: 'Room not found or access denied' });
      }
      
      // Create message
      const message = await ChatMessage.create({
        roomId,
        senderId: userId,
        content,
        type,
        fileUrl,
        fileName,
        replyTo
      });
      
      // Update room's last message and activity
      room.lastMessage = message._id;
      room.lastActivity = new Date();
      await room.save();
      
      // Populate message data
      await message.populate('senderId', 'firstName lastName profilePicture');
      if (replyTo) {
        await message.populate('replyTo');
      }
      
      // Broadcast message to room
      io.to(`room:${roomId}`).emit('chat:message', {
        roomId,
        message
      });
      
      // Send notifications to offline participants
      const offlineParticipants = room.participants.filter(p => 
        p.userId.toString() !== userId.toString() && !isUserOnline(p.userId.toString())
      );
      
      for (const participant of offlineParticipants) {
        await Notification.createNotification({
          recipient: participant.userId,
          sender: userId,
          type: 'chat_message',
          title: `New message from ${socket.user.firstName}`,
          message: content.substring(0, 100) + (content.length > 100 ? '...' : ''),
          actionUrl: `/chat/${roomId}`,
          data: { roomId, messageId: message._id }
        });
      }
      
    } catch (error) {
      console.error('Error sending message:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });
  
  // Mark messages as read
  socket.on('chat:mark_read', async (data) => {
    try {
      const { roomId, messageIds } = data;
      const userId = socket.user._id;
      
      await ChatMessage.updateMany(
        { _id: { $in: messageIds }, roomId },
        { $addToSet: { readBy: { userId, readAt: new Date() } } }
      );
      
      // Update room's last read timestamp
      const room = await ChatRoom.findById(roomId);
      if (room) {
        await room.updateLastRead(userId);
      }
      
      socket.to(`room:${roomId}`).emit('chat:messages_read', {
        roomId,
        userId,
        messageIds,
        timestamp: new Date()
      });
      
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  });
  
  // Edit a message
  socket.on('chat:edit_message', async (data) => {
    try {
      const { messageId, content } = data;
      const userId = socket.user._id;
      
      const message = await ChatMessage.findOne({
        _id: messageId,
        senderId: userId
      });
      
      if (!message) {
        return socket.emit('error', { message: 'Message not found or access denied' });
      }
      
      message.content = content;
      message.edited = true;
      message.editedAt = new Date();
      await message.save();
      
      await message.populate('senderId', 'firstName lastName profilePicture');
      
      io.to(`room:${message.roomId}`).emit('chat:message_edited', {
        roomId: message.roomId,
        message
      });
      
    } catch (error) {
      console.error('Error editing message:', error);
      socket.emit('error', { message: 'Failed to edit message' });
    }
  });
  
  // Delete a message
  socket.on('chat:delete_message', async (data) => {
    try {
      const { messageId } = data;
      const userId = socket.user._id;
      
      const message = await ChatMessage.findOne({
        _id: messageId,
        senderId: userId
      });
      
      if (!message) {
        return socket.emit('error', { message: 'Message not found or access denied' });
      }
      
      message.deleted = true;
      message.deletedAt = new Date();
      await message.save();
      
      io.to(`room:${message.roomId}`).emit('chat:message_deleted', {
        roomId: message.roomId,
        messageId
      });
      
    } catch (error) {
      console.error('Error deleting message:', error);
      socket.emit('error', { message: 'Failed to delete message' });
    }
  });
  
  // Typing indicator
  socket.on('chat:typing', (data) => {
    const { roomId, isTyping } = data;
    socket.to(`room:${roomId}`).emit('chat:user_typing', {
      roomId,
      userId: socket.user._id,
      firstName: socket.user.firstName,
      isTyping
    });
  });
  
  // Get user's chat rooms
  socket.on('chat:get_rooms', async () => {
    try {
      const rooms = await ChatRoom.getUserRooms(socket.user._id);
      socket.emit('chat:rooms', rooms);
    } catch (error) {
      console.error('Error getting chat rooms:', error);
      socket.emit('error', { message: 'Failed to get chat rooms' });
    }
  });
  
  // Start direct chat
  socket.on('chat:start_direct', async (data) => {
    try {
      const { recipientId } = data;
      const userId = socket.user._id;
      
      const room = await ChatRoom.getOrCreateDirectRoom(userId, recipientId);
      await room.populate('participants.userId', 'firstName lastName profilePicture');
      
      // If recipient is online, have them join the room
      if (isUserOnline(recipientId)) {
        const recipientSockets = getUserSockets(recipientId);
        recipientSockets.forEach(socketId => {
          const recipientSocket = io.sockets.sockets.get(socketId);
          if (recipientSocket) {
            joinRoom(recipientSocket, `room:${room._id}`);
          }
        });
      }
      
      joinRoom(socket, `room:${room._id}`);
      
      socket.emit('chat:room_created', room);
      
    } catch (error) {
      console.error('Error starting direct chat:', error);
      socket.emit('error', { message: 'Failed to start direct chat' });
    }
  });
};

module.exports = { registerChatEvents };
