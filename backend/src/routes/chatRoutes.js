const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const authMiddleware = require('../middlewares/authMiddleware');

// All chat routes require authentication
router.use(authMiddleware);

// Get user's chat rooms
router.get('/rooms', chatController.getChatRooms);

// Get unread messages count
router.get('/unread', chatController.getUnreadCount);

// Get or create direct chat room
router.post('/direct', chatController.getOrCreateDirectRoom);

// Get room messages
router.get('/:roomId/messages', chatController.getRoomMessages);

// Send a message
router.post('/:roomId/messages', chatController.sendMessage);

// Mark messages as read
router.post('/:roomId/read', chatController.markMessagesRead);

// Edit a message
router.patch('/messages/:messageId', chatController.editMessage);

// Delete a message
router.delete('/messages/:messageId', chatController.deleteMessage);

module.exports = router;
