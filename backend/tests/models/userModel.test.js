const bcrypt = require('bcryptjs');
const User = require('../../../src/models/userModel');
const { createTestUser, createTestAdmin, createTestInstructor, createTestLearner } = require('../../fixtures/testFixtures');

describe('User Model', () => {
  describe('User Creation', () => {
    it('should create a user with valid data', async () => {
      const user = await createTestUser();
      
      expect(user._id).toBeDefined();
      expect(user.email).toBe('testuser@example.com');
      expect(user.firstName).toBe('Test');
      expect(user.lastName).toBe('User');
      expect(user.role).toBe('Learner');
      expect(user.password).not.toBe('TestPassword123'); // Password should be hashed
    });

    it('should hash password before saving', async () => {
      const plainPassword = 'MySecurePassword123';
      const user = await createTestUser({ password: plainPassword });
      
      const isMatch = await bcrypt.compare(plainPassword, user.password);
      expect(isMatch).toBe(true);
    });

    it('should set default role to Learner', async () => {
      const user = await createTestUser({ role: undefined });
      expect(user.role).toBe('Learner');
    });

    it('should allow Admin role', async () => {
      const user = await createTestAdmin();
      expect(user.role).toBe('Admin');
    });

    it('should allow Instructor role', async () => {
      const user = await createTestInstructor();
      expect(user.role).toBe('Instructor');
    });
  });

  describe('Email Validation', () => {
    it('should require unique email', async () => {
      await createTestUser({ email: 'duplicate@test.com' });
      
      await expect(
        createTestUser({ email: 'duplicate@test.com' })
      ).rejects.toThrow();
    });

    it('should store email in lowercase', async () => {
      const user = await createTestUser({ email: 'TEST@EXAMPLE.COM' });
      expect(user.email).toBe('test@example.com');
    });
  });

  describe('User Capabilities', () => {
    it('should have default capabilities for Learner', async () => {
      const user = await createTestLearner();
      expect(user.capabilities.canLearn).toBe(true);
      expect(user.capabilities.canTeach).toBe(false);
      expect(user.capabilities.canAdmin).toBe(false);
    });

    it('should have capabilities for Instructor', async () => {
      const user = await createTestInstructor();
      expect(user.capabilities.canTeach).toBe(true);
      expect(user.capabilities.canLearn).toBe(true);
    });

    it('should have capabilities for Admin', async () => {
      const user = await createTestAdmin();
      expect(user.capabilities.canAdmin).toBe(true);
    });
  });

  describe('Enrollment', () => {
    it('should have empty enrolledCourses by default', async () => {
      const user = await createTestLearner();
      expect(user.enrolledCourses).toEqual([]);
    });
  });

  describe('Preferences', () => {
    it('should have default preferences', async () => {
      const user = await createTestLearner();
      expect(user.preferences).toEqual({
        notifications: true,
        theme: 'light',
        language: 'en'
      });
    });

    it('should allow updating preferences', async () => {
      const user = await createTestLearner();
      user.preferences.theme = 'dark';
      user.preferences.notifications = false;
      await user.save();
      
      const updatedUser = await User.findById(user._id);
      expect(updatedUser.preferences.theme).toBe('dark');
      expect(updatedUser.preferences.notifications).toBe(false);
    });
  });

  describe('Instructor Application', () => {
    it('should have default instructorApplication status', async () => {
      const user = await createTestLearner();
      expect(user.instructorApplication.status).toBe('none');
    });

    it('should allow updating instructor application', async () => {
      const user = await createTestLearner();
      user.instructorApplication.status = 'pending';
      user.instructorApplication.appliedDate = new Date();
      user.instructorApplication.applicationData = {
        experience: '5 years',
        expertise: ['JavaScript', 'React'],
        motivation: 'To share knowledge'
      };
      await user.save();
      
      const updatedUser = await User.findById(user._id);
      expect(updatedUser.instructorApplication.status).toBe('pending');
      expect(updatedUser.instructorApplication.applicationData.experience).toBe('5 years');
    });
  });

  describe('Password Hashing', () => {
    it('should not rehash password if not modified', async () => {
      const user = await createTestUser();
      const originalPassword = user.password;
      
      user.firstName = 'Updated';
      await user.save();
      
      expect(user.password).toBe(originalPassword);
    });

    it('should hash password with bcrypt', async () => {
      const user = await createTestUser();
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('TestPassword123', salt);
      expect(user.password).toBeDefined();
      expect(user.password).not.toBe('TestPassword123');
    });
  });

  describe('Virtual Fields', () => {
    it('should have fullName virtual', async () => {
      const user = await createTestUser({ firstName: 'John', lastName: 'Doe' });
      expect(user.fullName).toBe('John Doe');
    });
  });

  describe('Timestamps', () => {
    it('should set dateJoined on creation', async () => {
      const user = await createTestLearner();
      expect(user.dateJoined).toBeDefined();
    });
  });
});