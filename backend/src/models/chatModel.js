const mongoose = require('mongoose');

// Chat message schema
const chatMessageSchema = new mongoose.Schema({
  senderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  content: {
    type: String,
    required: true,
    maxlength: 2000
  },
  type: {
    type: String,
    enum: ['text', 'file', 'image', 'system'],
    default: 'text'
  },
  fileUrl: {
    type: String,
    default: null
  },
  fileName: {
    type: String,
    default: null
  },
  readBy: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    readAt: {
      type: Date,
      default: Date.now
    }
  }],
  edited: {
    type: Boolean,
    default: false
  },
  editedAt: {
    type: Date,
    default: null
  },
  deleted: {
    type: Boolean,
    default: false
  },
  deletedAt: {
    type: Date,
    default: null
  },
  replyTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ChatMessage',
    default: null
  }
}, {
  timestamps: true,
  _id: true
});

// Chat room schema
const chatRoomSchema = new mongoose.Schema({
  name: {
    type: String,
    maxlength: 100,
    default: null
  },
  type: {
    type: String,
    enum: ['direct', 'group', 'course'],
    required: true
  },
  participants: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['admin', 'member'],
      default: 'member'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    },
    lastReadAt: {
      type: Date,
      default: null
    },
    muted: {
      type: Boolean,
      default: false
    }
  }],
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    default: null
  },
  lastMessage: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ChatMessage',
    default: null
  },
  lastActivity: {
    type: Date,
    default: Date.now
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  }
}, {
  timestamps: true
});

// Indexes
chatMessageSchema.index({ roomId: 1, createdAt: -1 });
chatMessageSchema.index({ senderId: 1 });
chatRoomSchema.index({ participants: 1, lastActivity: -1 });
chatRoomSchema.index({ courseId: 1 });
chatRoomSchema.index({ type: 1 });

// Static method to create or get direct chat room
chatRoomSchema.statics.getOrCreateDirectRoom = async function(userId1, userId2) {
  let room = await this.findOne({
    type: 'direct',
    'participants.userId': { $all: [userId1, userId2] },
    participants: { $size: 2 }
  });
  
  if (!room) {
    room = await this.create({
      type: 'direct',
      participants: [
        { userId: userId1, role: 'member' },
        { userId: userId2, role: 'member' }
      ],
      createdBy: userId1
    });
  }
  
  return room;
};

// Static method to get user's chat rooms
chatRoomSchema.statics.getUserRooms = async function(userId, options = {}) {
  const { page = 1, limit = 20 } = options;
  
  const rooms = await this.find({
    'participants.userId': userId,
    isActive: true
  })
    .sort({ lastActivity: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .populate('participants.userId', 'firstName lastName profilePicture')
    .populate('lastMessage')
    .populate('courseId', 'title coverImage');
  
  return rooms;
};

// Instance method to add participant
chatRoomSchema.methods.addParticipant = function(userId, role = 'member') {
  const exists = this.participants.find(p => p.userId.toString() === userId.toString());
  if (!exists) {
    this.participants.push({ userId, role });
  }
  return this.save();
};

// Instance method to remove participant
chatRoomSchema.methods.removeParticipant = function(userId) {
  this.participants = this.participants.filter(p => p.userId.toString() !== userId.toString());
  return this.save();
};

// Instance method to update last read
chatRoomSchema.methods.updateLastRead = async function(userId) {
  const participant = this.participants.find(p => p.userId.toString() === userId.toString());
  if (participant) {
    participant.lastReadAt = new Date();
    await this.save();
  }
};

// Create models
const ChatMessage = mongoose.model('ChatMessage', chatMessageSchema);
const ChatRoom = mongoose.model('ChatRoom', chatRoomSchema);

module.exports = { ChatMessage, ChatRoom };
