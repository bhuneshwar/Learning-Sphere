const { ChatMessage, ChatRoom } = require('../models/chatModel');
const User = require('../models/userModel');

// Get user's chat rooms
const getChatRooms = async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const { page = 1, limit = 20 } = req.query;
    
    const rooms = await ChatRoom.getUserRooms(userId, {
      page: parseInt(page),
      limit: parseInt(limit)
    });
    
    res.json(rooms);
  } catch (error) {
    console.error('Error fetching chat rooms:', error);
    res.status(500).json({ message: 'Error fetching chat rooms' });
  }
};

// Get or create direct chat room
const getOrCreateDirectRoom = async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const { recipientId } = req.body;
    
    if (!recipientId) {
      return res.status(400).json({ message: 'Recipient ID is required' });
    }
    
    // Check if recipient exists
    const recipient = await User.findById(recipientId);
    if (!recipient) {
      return res.status(404).json({ message: 'Recipient not found' });
    }
    
    const room = await ChatRoom.getOrCreateDirectRoom(userId, recipientId);
    await room.populate('participants.userId', 'firstName lastName profilePicture');
    
    res.json(room);
  } catch (error) {
    console.error('Error creating direct room:', error);
    res.status(500).json({ message: 'Error creating direct room' });
  }
};

// Get room messages
const getRoomMessages = async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const { roomId } = req.params;
    const { page = 1, limit = 50 } = req.query;
    
    // Verify user is a participant
    const room = await ChatRoom.findOne({
      _id: roomId,
      'participants.userId': userId
    });
    
    if (!room) {
      return res.status(404).json({ message: 'Room not found or access denied' });
    }
    
    const messages = await ChatMessage.find({ roomId, deleted: false })
      .sort({ createdAt: -1 })
      .skip((parseInt(page) - 1) * parseInt(limit))
      .limit(parseInt(limit))
      .populate('senderId', 'firstName lastName profilePicture')
      .populate('replyTo');
    
    res.json(messages.reverse());
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ message: 'Error fetching messages' });
  }
};

// Send a message
const sendMessage = async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const { roomId } = req.params;
    const { content, type = 'text', fileUrl, fileName, replyTo } = req.body;
    
    if (!content && type === 'text') {
      return res.status(400).json({ message: 'Message content is required' });
    }
    
    // Verify room access
    const room = await ChatRoom.findOne({
      _id: roomId,
      'participants.userId': userId
    });
    
    if (!room) {
      return res.status(404).json({ message: 'Room not found or access denied' });
    }
    
    const message = await ChatMessage.create({
      roomId,
      senderId: userId,
      content,
      type,
      fileUrl,
      fileName,
      replyTo
    });
    
    // Update room's last message
    room.lastMessage = message._id;
    room.lastActivity = new Date();
    await room.save();
    
    await message.populate('senderId', 'firstName lastName profilePicture');
    if (replyTo) {
      await message.populate('replyTo');
    }
    
    res.status(201).json(message);
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ message: 'Error sending message' });
  }
};

// Edit a message
const editMessage = async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const { messageId } = req.params;
    const { content } = req.body;
    
    if (!content) {
      return res.status(400).json({ message: 'Message content is required' });
    }
    
    const message = await ChatMessage.findOne({
      _id: messageId,
      senderId: userId
    });
    
    if (!message) {
      return res.status(404).json({ message: 'Message not found or access denied' });
    }
    
    message.content = content;
    message.edited = true;
    message.editedAt = new Date();
    await message.save();
    
    await message.populate('senderId', 'firstName lastName profilePicture');
    
    res.json(message);
  } catch (error) {
    console.error('Error editing message:', error);
    res.status(500).json({ message: 'Error editing message' });
  }
};

// Delete a message
const deleteMessage = async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const { messageId } = req.params;
    
    const message = await ChatMessage.findOne({
      _id: messageId,
      senderId: userId
    });
    
    if (!message) {
      return res.status(404).json({ message: 'Message not found or access denied' });
    }
    
    message.deleted = true;
    message.deletedAt = new Date();
    await message.save();
    
    res.json({ message: 'Message deleted' });
  } catch (error) {
    console.error('Error deleting message:', error);
    res.status(500).json({ message: 'Error deleting message' });
  }
};

// Mark messages as read
const markMessagesRead = async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const { roomId } = req.params;
    
    const room = await ChatRoom.findOne({
      _id: roomId,
      'participants.userId': userId
    });
    
    if (!room) {
      return res.status(404).json({ message: 'Room not found or access denied' });
    }
    
    // Mark all unread messages as read
    await ChatMessage.updateMany(
      { roomId, 'readBy.userId': { $ne: userId } },
      { $push: { readBy: { userId, readAt: new Date() } } }
    );
    
    // Update last read timestamp
    await room.updateLastRead(userId);
    
    res.json({ message: 'Messages marked as read' });
  } catch (error) {
    console.error('Error marking messages as read:', error);
    res.status(500).json({ message: 'Error marking messages as read' });
  }
};

// Get unread messages count
const getUnreadCount = async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    
    const rooms = await ChatRoom.find({
      'participants.userId': userId
    });
    
    let totalUnread = 0;
    const unreadByRoom = [];
    
    for (const room of rooms) {
      const participant = room.participants.find(
        p => p.userId.toString() === userId.toString()
      );
      
      const lastReadAt = participant?.lastReadAt || new Date(0);
      
      const unreadCount = await ChatMessage.countDocuments({
        roomId: room._id,
        senderId: { $ne: userId },
        createdAt: { $gt: lastReadAt },
        deleted: false
      });
      
      totalUnread += unreadCount;
      if (unreadCount > 0) {
        unreadByRoom.push({
          roomId: room._id,
          unreadCount
        });
      }
    }
    
    res.json({ totalUnread, unreadByRoom });
  } catch (error) {
    console.error('Error getting unread count:', error);
    res.status(500).json({ message: 'Error getting unread count' });
  }
};

module.exports = {
  getChatRooms,
  getOrCreateDirectRoom,
  getRoomMessages,
  sendMessage,
  editMessage,
  deleteMessage,
  markMessagesRead,
  getUnreadCount
};
