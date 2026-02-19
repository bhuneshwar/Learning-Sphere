const authController = require('../../../src/controllers/authController');
const User = require('../../../src/models/userModel');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { 
  createMockReq, 
  createMockRes, 
  createMockNext,
  createTestUser,
  generateAuthToken,
  generateExpiredToken
} = require('../../fixtures/testFixtures');

describe('Auth Controller', () => {
  let mockReq, mockRes, mockNext;

  beforeEach(() => {
    mockReq = createMockReq();
    mockRes = createMockRes();
    mockNext = createMockNext();
    
    // Set environment variables for testing
    process.env.JWT_SECRET = 'test-jwt-secret';
  });

  describe('register', () => {
    it('should register a new user successfully', async () => {
      const userData = {
        email: 'newuser@example.com',
        password: 'SecurePassword123',
        firstName: 'New',
        lastName: 'User',
        role: 'Learner'
      };

      mockReq = createMockReq(null, userData);
      
      await authController.register(mockReq, mockRes, mockNext);

      expect(mockRes.statusCode).toBe(201);
      expect(mockRes.body.message).toBe('User registered successfully');
      
      const user = await User.findOne({ email: 'newuser@example.com' });
      expect(user).toBeDefined();
      expect(user.firstName).toBe('New');
      expect(user.lastName).toBe('User');
      expect(user.role).toBe('Learner');
    });

    it('should return 400 if required fields are missing', async () => {
      const incompleteUserData = {
        email: 'test@example.com',
        password: 'password123'
        // Missing firstName, lastName, role
      };

      mockReq = createMockReq(null, incompleteUserData);
      
      await authController.register(mockReq, mockRes, mockNext);

      expect(mockRes.statusCode).toBe(400);
      expect(mockRes.body.message).toBe('All fields are required');
    });

    it('should return 400 if email already exists', async () => {
      const userData = {
        email: 'existing@example.com',
        password: 'password123',
        firstName: 'Test',
        lastName: 'User',
        role: 'Learner'
      };

      // Create user first
      await createTestUser({ email: 'existing@example.com' });
      
      mockReq = createMockReq(null, userData);
      
      await authController.register(mockReq, mockRes, mockNext);

      expect(mockRes.statusCode).toBe(400);
      expect(mockRes.body.message).toBe('Email already exists');
    });

    it('should hash the password before saving', async () => {
      const userData = {
        email: 'hash-test@example.com',
        password: 'RawPassword123',
        firstName: 'Hash',
        lastName: 'Test',
        role: 'Learner'
      };

      mockReq = createMockReq(null, userData);
      
      await authController.register(mockReq, mockRes, mockNext);

      const user = await User.findOne({ email: 'hash-test@example.com' });
      const isPasswordHashed = await bcrypt.compare('RawPassword123', user.password);
      expect(isPasswordHashed).toBe(true);
      expect(user.password).not.toBe('RawPassword123');
    });
  });

  describe('login', () => {
    let testUser;

    beforeEach(async () => {
      testUser = await createTestUser({
        email: 'login@example.com',
        password: 'LoginPassword123'
      });
    });

    it('should login successfully with correct credentials', async () => {
      const loginData = {
        email: 'login@example.com',
        password: 'LoginPassword123'
      };

      mockReq = createMockReq(null, loginData);
      
      await authController.login(mockReq, mockRes, mockNext);

      expect(mockRes.statusCode).toBe(200);
      expect(mockRes.body.user).toBeDefined();
      expect(mockRes.body.user.email).toBe('login@example.com');
      expect(mockRes.body.token).toBeDefined();
    });

    it('should return 404 if user not found', async () => {
      const loginData = {
        email: 'nonexistent@example.com',
        password: 'password123'
      };

      mockReq = createMockReq(null, loginData);
      
      await authController.login(mockReq, mockRes, mockNext);

      expect(mockRes.statusCode).toBe(404);
      expect(mockRes.body.message).toBe('Invalid email or password');
    });

    it('should return 400 if password is incorrect', async () => {
      const loginData = {
        email: 'login@example.com',
        password: 'WrongPassword123'
      };

      mockReq = createMockReq(null, loginData);
      
      await authController.login(mockReq, mockRes, mockNext);

      expect(mockRes.statusCode).toBe(400);
      expect(mockRes.body.message).toBe('Invalid email or password');
    });

    it('should generate JWT token with correct payload', async () => {
      const loginData = {
        email: 'login@example.com',
        password: 'LoginPassword123'
      };

      mockReq = createMockReq(null, loginData);
      
      await authController.login(mockReq, mockRes, mockNext);

      const token = mockRes.body.token;
      const decoded = jwt.verify(token, 'test-jwt-secret');
      
      expect(decoded.id).toBe(testUser._id.toString());
      expect(decoded.role).toBe('Learner');
    });

    it('should set cookie with token', async () => {
      const loginData = {
        email: 'login@example.com',
        password: 'LoginPassword123'
      };

      mockReq = createMockReq(null, loginData);
      
      const cookieSpy = jest.spyOn(mockRes, 'cookie');
      
      await authController.login(mockReq, mockRes, mockNext);

      expect(cookieSpy).toHaveBeenCalledWith(
        'token',
        expect.any(String),
        expect.objectContaining({
          httpOnly: true,
          secure: false, // NODE_ENV !== 'production'
          sameSite: 'strict',
          maxAge: 3600000
        })
      );
    });

    it('should handle case-insensitive email', async () => {
      const loginData = {
        email: 'LOGIN@EXAMPLE.COM',
        password: 'LoginPassword123'
      };

      mockReq = createMockReq(null, loginData);
      
      await authController.login(mockReq, mockRes, mockNext);

      expect(mockRes.statusCode).toBe(200);
      expect(mockRes.body.user.email).toBe('login@example.com');
    });
  });

  describe('getUserProfile', () => {
    let testUser;

    beforeEach(async () => {
      testUser = await createTestUser({ email: 'profile@example.com' });
    });

    it('should return user profile successfully', async () => {
      mockReq = createMockReq(testUser);
      
      await authController.getUserProfile(mockReq, mockRes, mockNext);

      expect(mockRes.statusCode).toBe(200);
      expect(mockRes.body.email).toBe('profile@example.com');
      expect(mockRes.body.firstName).toBe('Test');
      expect(mockRes.body.password).toBeUndefined(); // Should not include password
    });

    it('should return 404 if user not found', async () => {
      mockReq = createMockReq({ _id: 'invalid-id', role: 'Learner' });
      
      await authController.getUserProfile(mockReq, mockRes, mockNext);

      expect(mockRes.statusCode).toBe(404);
      expect(mockRes.body.message).toBe('User not found');
    });
  });

  describe('updateUserProfile', () => {
    let testUser;

    beforeEach(async () => {
      testUser = await createTestUser({ email: 'update@example.com' });
    });

    it('should update user profile successfully', async () => {
      const updateData = {
        firstName: 'Updated',
        lastName: 'Name',
        bio: 'Updated bio',
        preferences: {
          theme: 'dark',
          notifications: false
        }
      };

      mockReq = createMockReq(testUser, updateData);
      
      await authController.updateUserProfile(mockReq, mockRes, mockNext);

      expect(mockRes.statusCode).toBe(200);
      expect(mockRes.body.message).toBe('Profile updated successfully');
      expect(mockRes.body.user.firstName).toBe('Updated');
      expect(mockRes.body.user.preferences.theme).toBe('dark');
    });

    it('should update individual preference fields', async () => {
      const updateData = {
        preferences: {
          notifications: false
        }
      };

      mockReq = createMockReq(testUser, updateData);
      
      await authController.updateUserProfile(mockReq, mockRes, mockNext);

      expect(mockRes.statusCode).toBe(200);
      expect(mockRes.body.user.preferences.notifications).toBe(false);
    });

    it('should return 404 if user not found', async () => {
      mockReq = createMockReq({ _id: 'invalid-id', role: 'Learner' });
      
      await authController.updateUserProfile(mockReq, mockRes, mockNext);

      expect(mockRes.statusCode).toBe(404);
      expect(mockRes.body.message).toBe('User not found');
    });
  });

  describe('forgotPassword', () => {
    let testUser;

    beforeEach(async () => {
      testUser = await createTestUser({ email: 'forgot@example.com' });
    });

    it('should generate password reset token', async () => {
      const emailData = {
        email: 'forgot@example.com'
      };

      mockReq = createMockReq(null, emailData);
      
      await authController.forgotPassword(mockReq, mockRes, mockNext);

      expect(mockRes.statusCode).toBe(200);
      expect(mockRes.body.message).toContain('Password reset token generated');

      const updatedUser = await User.findOne({ email: 'forgot@example.com' });
      expect(updatedUser.resetToken).toBeDefined();
      expect(updatedUser.resetTokenExpiry).toBeDefined();
    });

    it('should return 404 if user not found', async () => {
      const emailData = {
        email: 'nonexistent@example.com'
      };

      mockReq = createMockReq(null, emailData);
      
      await authController.forgotPassword(mockReq, mockRes, mockNext);

      expect(mockRes.statusCode).toBe(404);
      expect(mockRes.body.message).toBe('User not found');
    });
  });

  describe('resetPassword', () => {
    let testUser, resetToken;

    beforeEach(async () => {
      testUser = await createTestUser({ email: 'reset@example.com' });
      const crypto = require('crypto');
      resetToken = crypto.randomBytes(32).toString('hex');
      
      testUser.resetToken = resetToken;
      testUser.resetTokenExpiry = Date.now() + 3600000; // 1 hour
      await testUser.save();
    });

    it('should reset password with valid token', async () => {
      const resetData = {
        token: resetToken,
        newPassword: 'NewPassword123'
      };

      mockReq = createMockReq(null, resetData);
      
      await authController.resetPassword(mockReq, mockRes, mockNext);

      expect(mockRes.statusCode).toBe(200);
      expect(mockRes.body.message).toBe('Password reset successfully');

      const updatedUser = await User.findOne({ email: 'reset@example.com' });
      const isPasswordReset = await bcrypt.compare('NewPassword123', updatedUser.password);
      expect(isPasswordReset).toBe(true);
      expect(updatedUser.resetToken).toBeUndefined();
      expect(updatedUser.resetTokenExpiry).toBeUndefined();
    });

    it('should return 400 with invalid token', async () => {
      const resetData = {
        token: 'invalid-token',
        newPassword: 'NewPassword123'
      };

      mockReq = createMockReq(null, resetData);
      
      await authController.resetPassword(mockReq, mockRes, mockNext);

      expect(mockRes.statusCode).toBe(400);
      expect(mockRes.body.message).toBe('Invalid or expired token');
    });

    it('should return 400 with expired token', async () => {
      const expiredToken = 'expired-token';
      testUser.resetToken = expiredToken;
      testUser.resetTokenExpiry = Date.now() - 3600000; // 1 hour ago
      await testUser.save();

      const resetData = {
        token: expiredToken,
        newPassword: 'NewPassword123'
      };

      mockReq = createMockReq(null, resetData);
      
      await authController.resetPassword(mockReq, mockRes, mockNext);

      expect(mockRes.statusCode).toBe(400);
      expect(mockRes.body.message).toBe('Invalid or expired token');
    });
  });
});