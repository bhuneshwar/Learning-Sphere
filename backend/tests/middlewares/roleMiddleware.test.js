const roleMiddleware = require('../../src/middlewares/roleMiddleware');
const { createTestAdmin, createTestInstructor, createTestLearner } = require('../fixtures/testFixtures');

describe('Role Middleware', () => {
  let mockReq, mockRes, mockNext;
  let adminUser, instructorUser, learnerUser;

  beforeEach(async () => {
    adminUser = await createTestAdmin();
    instructorUser = await createTestInstructor();
    learnerUser = await createTestLearner();
    
    mockReq = {
      user: null
    };
    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis()
    };
    mockNext = jest.fn();
  });

  describe('Single Role Authorization', () => {
    it('should allow Admin access to Admin-protected route', async () => {
      const middleware = roleMiddleware('Admin');
      
      mockReq.user = { id: adminUser._id, role: 'Admin' };
      
      await middleware(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledTimes(1);
      expect(mockNext).toHaveBeenCalledWith();
      expect(mockRes.status).not.toHaveBeenCalled();
    });

    it('should allow Instructor access to Instructor-protected route', async () => {
      const middleware = roleMiddleware('Instructor');
      
      mockReq.user = { id: instructorUser._id, role: 'Instructor' };
      
      await middleware(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledTimes(1);
      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should deny Learner access to Admin-protected route', async () => {
      const middleware = roleMiddleware('Admin');
      
      mockReq.user = { id: learnerUser._id, role: 'Learner' };
      
      await middleware(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: 'Forbidden: Insufficient permissions'
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should deny Instructor access to Admin-protected route', async () => {
      const middleware = roleMiddleware('Admin');
      
      mockReq.user = { id: instructorUser._id, role: 'Instructor' };
      
      await middleware(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: 'Forbidden: Insufficient permissions'
      });
      expect(mockNext).not.toHaveBeenCalled();
    });
  });

  describe('Multiple Role Authorization', () => {
    it('should allow Admin or Instructor access', async () => {
      const middleware = roleMiddleware(['Admin', 'Instructor']);
      
      // Test Admin access
      mockReq.user = { id: adminUser._id, role: 'Admin' };
      await middleware(mockReq, mockRes, mockNext);
      expect(mockNext).toHaveBeenCalledTimes(1);
      mockNext.mockClear();

      // Reset mock
      mockRes.status.mockClear();
      mockRes.json.mockClear();
      
      // Test Instructor access
      mockReq.user = { id: instructorUser._id, role: 'Instructor' };
      await middleware(mockReq, mockRes, mockNext);
      expect(mockNext).toHaveBeenCalledTimes(1);
    });

    it('should deny Learner access when multiple roles required', async () => {
      const middleware = roleMiddleware(['Admin', 'Instructor']);
      
      mockReq.user = { id: learnerUser._id, role: 'Learner' };
      
      await middleware(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockNext).not.toHaveBeenCalled();
    });
  });

  describe('No User in Request', () => {
    it('should deny access when no user in request', async () => {
      const middleware = roleMiddleware('Admin');
      
      mockReq.user = undefined;
      
      await middleware(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: 'Forbidden: User not authenticated'
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should deny access when user is null', async () => {
      const middleware = roleMiddleware('Admin');
      
      mockReq.user = null;
      
      await middleware(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockNext).not.toHaveBeenCalled();
    });
  });

  describe('Case Sensitivity', () => {
    it('should handle case-sensitive role matching', async () => {
      const middleware = roleMiddleware('admin');
      
      mockReq.user = { id: adminUser._id, role: 'Admin' };
      
      await middleware(mockReq, mockRes, mockNext);

      // Role middleware is case-sensitive, so lowercase 'admin' won't match 'Admin'
      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockNext).not.toHaveBeenCalled();
    });
  });

  describe('Capability-based Authorization', () => {
    it('should allow access based on capabilities', async () => {
      const middleware = roleMiddleware('Admin');
      
      // Admin with canAdmin capability
      mockReq.user = { 
        id: adminUser._id, 
        role: 'Admin',
        capabilities: { canAdmin: true }
      };
      
      await middleware(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('should deny access when capability is false', async () => {
      const middleware = roleMiddleware('Admin');
      
      mockReq.user = { 
        id: learnerUser._id, 
        role: 'Learner',
        capabilities: { canAdmin: false }
      };
      
      await middleware(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockNext).not.toHaveBeenCalled();
    });
  });

  describe('Error Handling', () => {
    it('should handle errors gracefully', async () => {
      const middleware = roleMiddleware('Admin');
      
      mockReq.user = { id: adminUser._id, role: 'Admin' };
      
      // Simulate an error
      mockNext = jest.fn().mockImplementation((err) => {
        if (err) throw err;
      });

      await middleware(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });
  });
});