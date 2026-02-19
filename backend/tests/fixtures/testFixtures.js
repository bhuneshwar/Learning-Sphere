const jwt = require('jsonwebtoken');
const User = require('../../src/models/userModel');
const Course = require('../../src/models/courseModel');

const testConfig = require('../config/testConfig');

const createTestUser = async (userData = {}) => {
  const defaultUser = {
    firstName: 'Test',
    lastName: 'User',
    email: 'testuser@example.com',
    password: 'TestPassword123',
    role: 'Learner',
    ...userData
  };
  return await User.create(defaultUser);
};

const createTestAdmin = async () => {
  return await createTestUser({
    firstName: 'Admin',
    lastName: 'User',
    email: 'admin@example.com',
    role: 'Admin',
    capabilities: {
      canTeach: false,
      canLearn: true,
      canAdmin: true
    }
  });
};

const createTestInstructor = async () => {
  return await createTestUser({
    firstName: 'Instructor',
    lastName: 'User',
    email: 'instructor@example.com',
    role: 'Instructor',
    capabilities: {
      canTeach: true,
      canLearn: true,
      canAdmin: false
    }
  });
};

const createTestLearner = async () => {
  return await createTestUser({
    firstName: 'Learner',
    lastName: 'User',
    email: 'learner@example.com',
    role: 'Learner'
  });
};

const generateAuthToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET || testConfig.jwtSecret,
    { expiresIn: '1h' }
  );
};

const generateExpiredToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET || testConfig.jwtSecret,
    { expiresIn: '-1h' }
  );
};

const createTestCourse = async (instructor, courseData = {}) => {
  const defaultCourse = {
    title: 'Test Course',
    description: 'A test course description',
    instructor: instructor._id,
    category: 'Programming',
    level: 'Beginner',
    price: 49.99,
    sections: [
      {
        title: 'Introduction',
        order: 1,
        lessons: [
          {
            title: 'Getting Started',
            description: 'This is the first lesson',
            content: 'Welcome to the course',
            type: 'video',
            duration: 10,
            order: 1
          }
        ]
      }
    ],
    ...courseData
  };
  return await Course.create(defaultCourse);
};

const createMockReq = (user = null, body = {}, params = {}) => ({
  user: user ? { id: user._id, role: user.role } : null,
  body,
  params,
  header: (name) => {
    if (name === 'Authorization' && user) {
      return `Bearer ${generateAuthToken(user)}`;
    }
    return null;
  },
  headers: {
    'authorization': user ? `Bearer ${generateAuthToken(user)}` : ''
  }
});

const createMockRes = () => {
  const res = {
    statusCode: 200,
    status: function(code) {
      this.statusCode = code;
      return this;
    },
    json: function(data) {
      this.body = data;
      return this;
    },
    cookie: function() {
      return this;
    },
    body: null
  };
  return res;
};

const createMockNext = () => jest.fn();

module.exports = {
  createTestUser,
  createTestAdmin,
  createTestInstructor,
  createTestLearner,
  generateAuthToken,
  generateExpiredToken,
  createTestCourse,
  createMockReq,
  createMockRes,
  createMockNext
};