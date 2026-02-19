import React, { useState, useEffect, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { 
  setNotifications, 
  addNotification, 
  markAsRead, 
  markAllAsRead, 
  removeNotification, 
  clearNotifications,
  setUnreadCount,
  setLoading 
} from '../../store/slices/notificationSlice';
import { getSocket, getNotifications as socketGetNotifications } from '../../services/socketService';
import api from '../../services/apiConfig';
import './NotificationCenter.css';

const NotificationCenter = ({ isOpen, onClose }) => {
  const dispatch = useDispatch();
  const { user } = useSelector(state => state.auth);
  const { notifications, unreadCount, loading, hasMore, page } = useSelector(state => state.notifications);
  const { connected } = useSelector(state => state.socket);
  
  const [filter, setFilter] = useState('all');

  // Load initial notifications
  useEffect(() => {
    if (isOpen && user) {
      fetchNotifications(1, true);
    }
  }, [isOpen, user]);

  // Subscribe to real-time notifications via socket
  useEffect(() => {
    const socket = getSocket();
    if (socket && connected) {
      // Listen for new notifications
      socket.on('notification:new', (notification) => {
        dispatch(addNotification(notification));
        dispatch(setUnreadCount(unreadCount + 1));
      });

      // Listen for notifications list
      socket.on('notifications:list', (data) => {
        dispatch(setNotifications(data.notifications));
        dispatch(setUnreadCount(data.unreadCount));
        dispatch(setLoading(false));
      });

      // Listen for read updates
      socket.on('notification:read', (data) => {
        dispatch(markAsRead(data.notificationId));
        dispatch(setUnreadCount(data.unreadCount));
      });

      // Listen for all read updates
      socket.on('notifications:all_read', (data) => {
        dispatch(markAllAsRead());
      });

      // Listen for notification deletion
      socket.on('notification:deleted', (data) => {
        dispatch(removeNotification(data.notificationId));
        dispatch(setUnreadCount(data.unreadCount));
      });

      // Request initial notifications via socket
      socketGetNotifications({ page: 1, limit: 20, filter });

      return () => {
        socket.off('notification:new');
        socket.off('notifications:list');
        socket.off('notification:read');
        socket.off('notifications:all_read');
        socket.off('notification:deleted');
      };
    }
  }, [connected, dispatch]);

  const fetchNotifications = async (pageNum = 1, reset = true) => {
    try {
      dispatch(setLoading(true));
      const response = await api.get('/notifications', {
        params: {
          page: pageNum,
          limit: 20,
          filter: filter !== 'all' ? filter : undefined
        }
      });
      
      const { notifications: newNotifications, unreadCount: count } = response.data;
      
      if (reset) {
        dispatch(setNotifications(newNotifications || []));
      } else {
        dispatch(setNotifications([...notifications, ...(newNotifications || [])]));
      }
      
      dispatch(setUnreadCount(count));
    } catch (error) {
      console.error('Error fetching notifications:', error);
      dispatch(setNotifications([]));
    } finally {
      dispatch(setLoading(false));
    }
  };

  const handleMarkAsRead = async (notificationId) => {
    try {
      // Update via socket
      const socket = getSocket();
      if (socket && connected) {
        socket.emit('notification:mark_read', { notificationId });
      }
      
      // Also update via API for persistence
      await api.patch(`/notifications/${notificationId}/read`);
      dispatch(markAsRead(notificationId));
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      // Update via socket
      const socket = getSocket();
      if (socket && connected) {
        socket.emit('notifications:mark_all_read');
      }
      
      // Also update via API
      await api.patch('/notifications/mark-all-read');
      dispatch(markAllAsRead());
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  };

  const handleDeleteNotification = async (notificationId) => {
    try {
      // Delete via socket
      const socket = getSocket();
      if (socket && connected) {
        socket.emit('notification:delete', { notificationId });
      }
      
      // Also delete via API
      await api.delete(`/notifications/${notificationId}`);
      dispatch(removeNotification(notificationId));
    } catch (error) {
      console.error('Error deleting notification:', error);
    }
  };

  const handleClearAll = async () => {
    const confirm = window.confirm('Are you sure you want to clear all notifications?');
    if (confirm) {
      try {
        // Clear via socket
        const socket = getSocket();
        if (socket && connected) {
          socket.emit('notifications:clear_all');
        }
        
        // Also clear via API
        await api.delete('/notifications/clear-all');
        dispatch(clearNotifications());
      } catch (error) {
        console.error('Error clearing notifications:', error);
      }
    }
  };

  const loadMore = () => {
    if (hasMore && !loading) {
      fetchNotifications(page + 1, false);
    }
  };

  const handleFilterChange = (newFilter) => {
    setFilter(newFilter);
    fetchNotifications(1, true);
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'course_update': return '📚';
      case 'new_course': return '🆕';
      case 'enrollment': return '🎓';
      case 'assignment': return '📋';
      case 'deadline': return '⏰';
      case 'achievement': return '🏆';
      case 'message': return '💬';
      case 'system': return '⚙️';
      case 'progress_milestone': return '📊';
      case 'course_completed': return '🎓';
      case 'new_review': return '⭐';
      case 'instructor_approved': return '✅';
      case 'chat_message': return '💬';
      default: return '🔔';
    }
  };

  const formatTimestamp = (timestamp) => {
    const now = new Date();
    const notificationTime = new Date(timestamp);
    const diffMs = now - notificationTime;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return notificationTime.toLocaleDateString();
  };

  const filteredNotifications = notifications.filter(notification => {
    if (filter === 'unread') return !notification.read;
    if (filter === 'read') return notification.read;
    return true;
  });

  if (!isOpen) return null;

  return (
    <div className="notification-center-overlay" onClick={onClose}>
      <div className="notification-center" onClick={(e) => e.stopPropagation()}>
        <div className="notification-header">
          <div className="header-content">
            <h3>Notifications</h3>
            {connected ? (
              <span className="realtime-badge">● Real-time</span>
            ) : null}
            {unreadCount > 0 && (
              <span className="unread-badge">{unreadCount} unread</span>
            )}
          </div>
          <div className="header-actions">
            <button 
              className="btn btn-ghost btn-sm"
              onClick={handleMarkAllAsRead}
              disabled={unreadCount === 0}
            >
              Mark all read
            </button>
            <button 
              className="btn btn-ghost btn-sm"
              onClick={handleClearAll}
            >
              Clear all
            </button>
            <button className="close-btn" onClick={onClose}>
              ✕
            </button>
          </div>
        </div>

        <div className="notification-filters">
          <button
            className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
            onClick={() => handleFilterChange('all')}
          >
            All ({notifications.length})
          </button>
          <button
            className={`filter-btn ${filter === 'unread' ? 'active' : ''}`}
            onClick={() => handleFilterChange('unread')}
          >
            Unread ({unreadCount})
          </button>
          <button
            className={`filter-btn ${filter === 'read' ? 'active' : ''}`}
            onClick={() => handleFilterChange('read')}
          >
            Read ({notifications.length - unreadCount})
          </button>
        </div>

        <div className="notification-list">
          {loading && notifications.length === 0 ? (
            <div className="loading-state">
              <div className="loading-spinner"></div>
              <p>Loading notifications...</p>
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div className="empty-notifications">
              <div className="empty-icon">🔔</div>
              <h4>No notifications</h4>
              <p>You're all caught up!</p>
            </div>
          ) : (
            <>
              {filteredNotifications.map((notification) => (
                <div
                  key={notification._id}
                  className={`notification-item ${!notification.read ? 'unread' : ''}`}
                  onClick={() => !notification.read && handleMarkAsRead(notification._id)}
                >
                  <div className="notification-icon">
                    {getNotificationIcon(notification.type)}
                  </div>
                  
                  <div className="notification-content">
                    <div className="notification-title">
                      {notification.title}
                    </div>
                    <div className="notification-message">
                      {notification.message}
                    </div>
                    <div className="notification-meta">
                      <span className="notification-time">
                        {formatTimestamp(notification.createdAt)}
                      </span>
                      {notification.actionUrl && (
                        <a 
                          href={notification.actionUrl}
                          className="notification-action"
                          onClick={(e) => e.stopPropagation()}
                        >
                          View
                        </a>
                      )}
                    </div>
                  </div>
                  
                  <div className="notification-actions">
                    {!notification.read && (
                      <button
                        className="mark-read-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMarkAsRead(notification._id);
                        }}
                        title="Mark as read"
                      >
                        ✓
                      </button>
                    )}
                    <button
                      className="delete-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteNotification(notification._id);
                      }}
                      title="Delete notification"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
              
              {hasMore && (
                <button 
                  className="load-more-btn"
                  onClick={loadMore}
                  disabled={loading}
                >
                  {loading ? 'Loading...' : 'Load More'}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default NotificationCenter;
