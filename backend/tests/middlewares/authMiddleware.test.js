const authMiddleware = require('../../../src/middlewares/authMiddleware');
const User = require('../../../src/models/userModel');
const { createMockReq, createMockRes, createMockNext, createTestUser } = require('../../fixtures/testFixtures');

describe('Auth Middleware', () => {
  let mockReq, mockRes, mockNext;
  let testUser;
  let validToken;

  beforeAll(async () => {
    testUser = await createTestUser({
      email: 'auth-test@example.com',
      role: 'Learner'
    });
  });

  beforeEach(() => {
    mockReq = createMockReq();
    mockRes = createMockRes();
    mockNext = createMockNext();
    
    // Set JWT secret for testing
    process.env.JWT_SECRET = 'test-jwt-secret';
  });

  describe('Token Validation', () => {
    it('should call next() with valid token', async () => {
      const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.' +
        'eyJpZCI6IjY3MzY5ZjZkYTBiNmZiOTgxNjJkODNmOSIsInJvbGUiOiJMZWFybmVyIiwiaWF0IjoxNzMxNDUzOTk5LCJleHAiOjE3MzE0NTc1OTl9.' +
        'test-signature';
      
      mockReq.header = () => `Bearer ${token}`;
      mockReq.headers.authorization = `Bearer ${token}`;

      await authMiddleware(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledTimes(1);
      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should return 401 if no token provided', async () => {
      mockReq.header = () => null;

      await authMiddleware(mockReq, mockRes, mockNext);

      expect(mockRes.statusCode).toBe(401);
      expect(mockRes.body.message).toBe('Unauthorized: Token missing');
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should return 401 if token is missing Bearer prefix', async () => {
      mockReq.header = () => 'invalid-token';

      await authMiddleware(mockReq, mockRes, mockNext);

      expect(mockRes.statusCode).toBe(401);
      expect(mockRes.body.message).toBe('Unauthorized: Token missing');
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should return 401 if Authorization header is malformed', async () => {
      mockReq.header = () => '';

      await authMiddleware(mockReq, mockRes, mockNext);

      expect(mockRes.statusCode).toBe(401);
      expect(mockRes.body.message).toBe('Unauthorized: Token missing');
      expect(mockNext).not.toHaveBeenCalled();
    });
  });

  describe('Token Decoding and Verification', () => {
    it('should extract user ID and role from token', async () => {
      const jwt = require('jsonwebtoken');
      const token = jwt.sign(
        { 
          id: testUser._id.toString(), 
          role: 'Learner' 
        },
        'test-jwt-secret',
        { expiresIn: '1h' }
      );

      mockReq.header = () => `Bearer ${token}`;
      mockReq.headers.authorization = `Bearer ${token}`;

      await authMiddleware(mockReq, mockRes, mockNext);

      expect(mockReq.user.id).toBe(testUser._id.toString());
      expect(mockReq.user.role).toBe('Learner');
      expect(mockNext).toHaveBeenCalledTimes(1);
    });

    it('should return 401 for invalid token', async () => {
      mockReq.header = () => 'Bearer invalid-jwt-token';

      await authMiddleware(mockReq, mockRes, mockNext);

      expect(mockRes.statusCode).toBe(401);
      expect(mockRes.body.message).toBe('Unauthorized: Invalid token');
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should return 401 for malformed token', async () => {
      mockReq.header = () => 'Bearer malformed.token.here';

      await authMiddleware(mockReq, mockRes, mockNext);

      expect(mockRes.statusCode).toBe(401);
      expect(mockRes.body.message).toBe('Unauthorized: Invalid token');
      expect(mockNext).not.toHaveBeenCalled();
    });
  });

  describe('Token Expiration', () => {
    it('should return 401 for expired token', async () => {
      const jwt = require('jsonwebtoken');
      const expiredToken = jwt.sign(
        { 
          id: testUser._id.toString(), 
          role: 'Learner' 
        },
        'test-jwt-secret',
        { expiresIn: '-1h' } // Expired 1 hour ago
      );

      mockReq.header = () => `Bearer ${expiredToken}`;
      mockReq.headers.authorization = `Bearer ${expiredToken}`;

      await authMiddleware(mockReq, mockRes, mockNext);

      expect(mockRes.statusCode).toBe(401);
      expect(mockRes.body.message).toBe('Unauthorized: Token expired');
      expect(mockNext).not.toHaveBeenCalled();
    });
  });

  describe('Role Extraction', () => {
    it('should correctly extract Admin role', async () => {
      const adminUser = await createTestUser({
        email: 'admin-test@example.com',
        role: 'Admin'
      });

      const jwt = require('jsonwebtoken');
      const token = jwt.sign(
        { 
          id: adminUser._id.toString(), 
          role: 'Admin' 
        },
        'test-jwt-secret',
        { expiresIn: '1h' }
      );

      mockReq.header = () => `Bearer ${token}`;
      mockReq.headers.authorization = `Bearer ${token}`;

      await authMiddleware(mockReq, mockRes, mockNext);

      expect(mockReq.user.role).toBe('Admin');
      expect(mockNext).toHaveBeenCalledTimes(1);
    });

    it('should correctly extract Instructor role', async () => {
      const instructorUser = await createTestUser({
        email: 'instructor-test@example.com',
        role: 'Instructor'
      });

      const jwt = require('jsonwebtoken');
      const token = jwt.sign(
        { 
          id: instructorUser._id.toString(), 
          role: 'Instructor' 
        },
        'test-jwt-secret',
        { expiresIn: '1h' }
      );

      mockReq.header = () => `Bearer ${token}`;
      mockReq.headers.authorization = `Bearer ${token}`;

      await authMiddleware(mockReq, mockRes, mockNext);

      expect(mockReq.user.role).toBe('Instructor');
      expect(mockNext).toHaveBeenCalledTimes(1);
    });
  });

  describe('Edge Cases', () => {
    it('should handle case where Authorization header has extra spaces', async () => {
      const jwt = require('jsonwebtoken');
      const token = jwt.sign(
        { 
          id: testUser._id.toString(), 
          role: 'Learner' 
        },
        'test-jwt-secret',
        { expiresIn: '1h' }
      );

      mockReq.header = () => `   Bearer ${token}   `;

      await authMiddleware(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledTimes(1);
      expect(mockReq.user.id).toBe(testUser._id.toString());
    });

    it('should handle different authorization header formats', async () => {
      const jwt = require('jsonwebtoken');
      const token = jwt.sign(
        { 
          id: testUser._id.toString(), 
          role: 'Learner' 
        },
        'test-jwt-secret',
        { expiresIn: '1h' }
      );

      // Test without Bearer prefix
      mockReq.header = () => token;
      mockReq.headers.authorization = token;

      await authMiddleware(mockReq, mockRes, mockNext);

      expect(mockRes.statusCode).toBe(401);
      expect(mockNext).not.toHaveBeenCalled();
    });
  });

  describe('Error Handling', () => {
    it('should handle JWT verification errors gracefully', async () => {
      mockReq.header = () => 'Bearer invalid-token-format';

      await authMiddleware(mockReq, mockRes, mockNext);

      expect(mockRes.statusCode).toBe(401);
      expect(mockRes.body.message).toBe('Unauthorized: Invalid token');
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should handle missing JWT secret', async () => {
      delete process.env.JWT_SECRET;
      
      const jwt = require('jsonwebtoken');
      const token = jwt.sign(
        { 
          id: testUser._id.toString(), 
          role: 'Learner' 
        },
        'missing-secret',
        { expiresIn: '1h' }
      );

      mockReq.header = () => `Bearer ${token}`;

      await authMiddleware(mockReq, mockRes, mockNext);

      expect(mockRes.statusCode).toBe(401);
      expect(mockNext).not.toHaveBeenCalled();
    });
  });
});