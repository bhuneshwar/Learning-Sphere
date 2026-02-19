const Notification = require('../models/notificationModel');

// Get user's notifications
const getNotifications = async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const { page = 1, limit = 20, filter = 'all' } = req.query;
    
    const notifications = await Notification.getUserNotifications(userId, {
      page: parseInt(page),
      limit: parseInt(limit),
      filter
    });
    
    const unreadCount = await Notification.getUnreadCount(userId);
    const totalCount = await Notification.countDocuments({ recipient: userId });
    
    res.json({
      notifications,
      unreadCount,
      hasMore: notifications.length === parseInt(limit),
      totalCount
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ message: 'Error fetching notifications' });
  }
};

// Get unread count
const getUnreadCount = async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const count = await Notification.getUnreadCount(userId);
    res.json({ count });
  } catch (error) {
    console.error('Error getting unread count:', error);
    res.status(500).json({ message: 'Error getting unread count' });
  }
};

// Mark notification as read
const markAsRead = async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const { notificationId } = req.params;
    
    const notification = await Notification.markAsRead(notificationId, userId);
    
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    
    const unreadCount = await Notification.getUnreadCount(userId);
    
    res.json({ notification, unreadCount });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ message: 'Error marking notification as read' });
  }
};

// Mark all notifications as read
const markAllAsRead = async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const count = await Notification.markAllAsRead(userId);
    res.json({ message: 'All notifications marked as read', count });
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    res.status(500).json({ message: 'Error marking all notifications as read' });
  }
};

// Delete a notification
const deleteNotification = async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const { notificationId } = req.params;
    
    const result = await Notification.findOneAndDelete({
      _id: notificationId,
      recipient: userId
    });
    
    if (!result) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    
    const unreadCount = await Notification.getUnreadCount(userId);
    
    res.json({ message: 'Notification deleted', unreadCount });
  } catch (error) {
    console.error('Error deleting notification:', error);
    res.status(500).json({ message: 'Error deleting notification' });
  }
};

// Clear all notifications
const clearAllNotifications = async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const count = await Notification.clearAll(userId);
    res.json({ message: 'All notifications cleared', count });
  } catch (error) {
    console.error('Error clearing notifications:', error);
    res.status(500).json({ message: 'Error clearing notifications' });
  }
};

// Create a notification (for internal use)
const createNotification = async (req, res) => {
  try {
    const { recipient, type, title, message, actionUrl, data, priority } = req.body;
    const senderId = req.user.id || req.user.userId;
    
    const notification = await Notification.createNotification({
      recipient,
      sender: senderId,
      type,
      title,
      message,
      actionUrl,
      data,
      priority
    });
    
    res.status(201).json(notification);
  } catch (error) {
    console.error('Error creating notification:', error);
    res.status(500).json({ message: 'Error creating notification' });
  }
};

module.exports = {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  clearAllNotifications,
  createNotification
};
