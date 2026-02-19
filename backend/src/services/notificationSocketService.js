const Notification = require('../models/notificationModel');
const { getUserSockets } = require('../config/socket');

const registerNotificationEvents = (io, socket) => {
  // Get notifications
  socket.on('notifications:get', async (data = {}) => {
    try {
      const { page = 1, limit = 20, filter = 'all' } = data;
      const userId = socket.user._id;
      
      const notifications = await Notification.getUserNotifications(userId, {
        page,
        limit,
        filter
      });
      
      const unreadCount = await Notification.getUnreadCount(userId);
      
      socket.emit('notifications:list', {
        notifications,
        unreadCount,
        page,
        hasMore: notifications.length === limit
      });
      
    } catch (error) {
      console.error('Error getting notifications:', error);
      socket.emit('error', { message: 'Failed to get notifications' });
    }
  });
  
  // Mark notification as read
  socket.on('notification:mark_read', async (data) => {
    try {
      const { notificationId } = data;
      const userId = socket.user._id;
      
      const notification = await Notification.markAsRead(notificationId, userId);
      
      if (notification) {
        const unreadCount = await Notification.getUnreadCount(userId);
        socket.emit('notification:read', {
          notificationId,
          unreadCount
        });
      }
      
    } catch (error) {
      console.error('Error marking notification as read:', error);
      socket.emit('error', { message: 'Failed to mark notification as read' });
    }
  });
  
  // Mark all notifications as read
  socket.on('notifications:mark_all_read', async () => {
    try {
      const userId = socket.user._id;
      const count = await Notification.markAllAsRead(userId);
      
      socket.emit('notifications:all_read', { count });
      
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      socket.emit('error', { message: 'Failed to mark all notifications as read' });
    }
  });
  
  // Delete notification
  socket.on('notification:delete', async (data) => {
    try {
      const { notificationId } = data;
      const userId = socket.user._id;
      
      await Notification.findOneAndDelete({
        _id: notificationId,
        recipient: userId
      });
      
      const unreadCount = await Notification.getUnreadCount(userId);
      
      socket.emit('notification:deleted', {
        notificationId,
        unreadCount
      });
      
    } catch (error) {
      console.error('Error deleting notification:', error);
      socket.emit('error', { message: 'Failed to delete notification' });
    }
  });
  
  // Clear all notifications
  socket.on('notifications:clear_all', async () => {
    try {
      const userId = socket.user._id;
      const count = await Notification.clearAll(userId);
      
      socket.emit('notifications:cleared', { count });
      
    } catch (error) {
      console.error('Error clearing notifications:', error);
      socket.emit('error', { message: 'Failed to clear notifications' });
    }
  });
  
  // Get unread count
  socket.on('notifications:unread_count', async () => {
    try {
      const userId = socket.user._id;
      const count = await Notification.getUnreadCount(userId);
      
      socket.emit('notifications:unread_count', { count });
      
    } catch (error) {
      console.error('Error getting unread count:', error);
    }
  });
};

// Helper function to send notification to a user
const sendNotificationToUser = async (io, userId, notification) => {
  const sockets = getUserSockets(userId);
  
  sockets.forEach(socketId => {
    const socket = io.sockets.sockets.get(socketId);
    if (socket) {
      socket.emit('notification:new', notification);
    }
  });
};

// Create and send notification
const createAndSendNotification = async (io, notificationData) => {
  try {
    const notification = await Notification.createNotification(notificationData);
    await sendNotificationToUser(io, notificationData.recipient.toString(), notification);
    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
    throw error;
  }
};

module.exports = {
  registerNotificationEvents,
  sendNotificationToUser,
  createAndSendNotification
};
