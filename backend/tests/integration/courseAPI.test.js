const request = require('supertest');
const app = require('../../src/index');
const User = require('../../src/models/userModel');
const Course = require('../../src/models/courseModel');
const { createTestUser, createTestCourse, createMockReq, createMockRes } = require('../fixtures/testFixtures');

// Mock external services before requiring the app
jest.mock('stripe', () => {
  return jest.fn().mockImplementation(() => ({
    customers: { create: jest.fn() },
    paymentIntents: { create: jest.fn() },
    subscriptions: { create: jest.fn() }
  }));
});

// Set environment variables for testing
process.env.STRIPE_SECRET_KEY = 'sk_test_12345';
process.env.JWT_SECRET = 'test-jwt-secret-key';
process.env.OPENROUTER_API_KEY = 'test-key';
process.env.CLOUDINARY_CLOUD_NAME = 'test-cloud';
process.env.CLOUDINARY_API_KEY = 'test-key';
process.env.CLOUDINARY_API_SECRET = 'test-secret';

describe('Course API Integration Tests', () => {
  let instructor, learner, instructorToken, learnerToken;

  beforeEach(async () => {
    instructor = await createTestUser({
      email: 'instructor@example.com',
      role: 'Instructor',
      capabilities: { canTeach: true }
    });

    learner = await createTestUser({
      email: 'learner@example.com',
      role: 'Learner'
    });

    // Generate tokens for authentication
    const jwt = require('jsonwebtoken');
    instructorToken = jwt.sign({ id: instructor._id, role: 'Instructor' }, 'test-jwt-secret');
    learnerToken = jwt.sign({ id: learner._id, role: 'Learner' }, 'test-jwt-secret');
  });

  describe('POST /api/courses', () => {
    it('should create a new course as instructor', async () => {
      const courseData = {
        title: 'Integration Test Course',
        description: 'A course created during integration testing',
        category: 'Programming',
        level: 'Beginner',
        price: 49.99
      };

      const response = await request(app)
        .post('/api/courses')
        .set('Authorization', `Bearer ${instructorToken}`)
        .send(courseData)
        .expect(201);

      expect(response.body.message).toBe('Course created successfully');
      expect(response.body.course.title).toBe(courseData.title);
      
      const course = await Course.findOne({ title: courseData.title });
      expect(course).toBeDefined();
      expect(course.instructor).toEqual(instructor._id);
    });

    it('should not allow non-instructors to create courses', async () => {
      const courseData = {
        title: 'Unauthorized Course',
        description: 'This should not work',
        category: 'Programming',
        level: 'Beginner',
        price: 0
      };

      await request(app)
        .post('/api/courses')
        .set('Authorization', `Bearer ${learnerToken}`)
        .send(courseData)
        .expect(403);

      const course = await Course.findOne({ title: courseData.title });
      expect(course).toBeNull();
    });

    it('should validate required fields', async () => {
      const incompleteCourseData = {
        title: 'Incomplete Course'
        // Missing description, category, etc.
      };

      await request(app)
        .post('/api/courses')
        .set('Authorization', `Bearer ${instructorToken}`)
        .send(incompleteCourseData)
        .expect(400);
    });
  });

  describe('GET /api/courses', () => {
    let publishedCourse, draftCourse;

    beforeEach(async () => {
      publishedCourse = await createTestCourse(instructor, {
        title: 'Published Course',
        isPublished: true
      });

      draftCourse = await createTestCourse(instructor, {
        title: 'Draft Course',
        isPublished: false
      });
    });

    it('should return all published courses', async () => {
      const response = await request(app)
        .get('/api/courses')
        .expect(200);

      expect(Array.isArray(response.body.courses)).toBe(true);
      expect(response.body.courses).toHaveLength(1);
      expect(response.body.courses[0].title).toBe('Published Course');
    });

    it('should filter courses by category', async () => {
      await createTestCourse(instructor, {
        title: 'Design Course',
        category: 'Design',
        isPublished: true
      });

      const response = await request(app)
        .get('/api/courses?category=Programming')
        .expect(200);

      expect(response.body.courses).toHaveLength(1);
      expect(response.body.courses[0].category).toBe('Programming');
    });

    it('should filter courses by level', async () => {
      const response = await request(app)
        .get('/api/courses?level=Beginner')
        .expect(200);

      expect(response.body.courses).toHaveLength(1);
      expect(response.body.courses[0].level).toBe('Beginner');
    });
  });

  describe('GET /api/courses/:id', () => {
    let testCourse;

    beforeEach(async () => {
      testCourse = await createTestCourse(instructor, {
        title: 'Specific Test Course',
        isPublished: true
      });
    });

    it('should return course by ID', async () => {
      const response = await request(app)
        .get(`/api/courses/${testCourse._id}`)
        .expect(200);

      expect(response.body.course.title).toBe('Specific Test Course');
      expect(response.body.course.instructor.firstName).toBe('Instructor');
    });

    it('should return 404 for non-existent course', async () => {
      await request(app)
        .get('/api/courses/507f1f77bcf86cd799439011')
        .expect(404);
    });

    it('should not return draft courses to non-instructors', async () => {
      const draftCourse = await createTestCourse(instructor, {
        title: 'Draft Course',
        isPublished: false
      });

      await request(app)
        .get(`/api/courses/${draftCourse._id}`)
        .set('Authorization', `Bearer ${learnerToken}`)
        .expect(404);
    });
  });

  describe('PUT /api/courses/:id', () => {
    let testCourse;

    beforeEach(async () => {
      testCourse = await createTestCourse(instructor, {
        title: 'Course to Update',
        description: 'Original description'
      });
    });

    it('should update course as owner instructor', async () => {
      const updates = {
        title: 'Updated Course Title',
        description: 'Updated description'
      };

      const response = await request(app)
        .put(`/api/courses/${testCourse._id}`)
        .set('Authorization', `Bearer ${instructorToken}`)
        .send(updates)
        .expect(200);

      expect(response.body.message).toBe('Course updated successfully');
      expect(response.body.course.title).toBe('Updated Course Title');
      expect(response.body.course.description).toBe('Updated description');

      const updatedCourse = await Course.findById(testCourse._id);
      expect(updatedCourse.title).toBe('Updated Course Title');
    });

    it('should not allow other instructors to update course', async () => {
      const otherInstructor = await createTestUser({
        email: 'other@example.com',
        role: 'Instructor',
        capabilities: { canTeach: true }
      });

      const otherToken = require('jsonwebtoken').sign(
        { id: otherInstructor._id, role: 'Instructor' },
        'test-jwt-secret'
      );

      const updates = {
        title: 'Unauthorized Update'
      };

      await request(app)
        .put(`/api/courses/${testCourse._id}`)
        .set('Authorization', `Bearer ${otherToken}`)
        .send(updates)
        .expect(403);
    });

    it('should publish course', async () => {
      const response = await request(app)
        .put(`/api/courses/${testCourse._id}/publish`)
        .set('Authorization', `Bearer ${instructorToken}`)
        .expect(200);

      expect(response.body.message).toBe('Course published successfully');
      expect(response.body.course.isPublished).toBe(true);
      expect(response.body.course.publishedAt).toBeDefined();
    });
  });

  describe('DELETE /api/courses/:id', () => {
    let testCourse;

    beforeEach(async () => {
      testCourse = await createTestCourse(instructor, {
        title: 'Course to Delete'
      });
    });

    it('should delete course as owner instructor', async () => {
      await request(app)
        .delete(`/api/courses/${testCourse._id}`)
        .set('Authorization', `Bearer ${instructorToken}`)
        .expect(200);

      expect(response.body.message).toBe('Course deleted successfully');

      const deletedCourse = await Course.findById(testCourse._id);
      expect(deletedCourse).toBeNull();
    });

    it('should not allow other users to delete course', async () => {
      await request(app)
        .delete(`/api/courses/${testCourse._id}`)
        .set('Authorization', `Bearer ${learnerToken}`)
        .expect(403);

      const course = await Course.findById(testCourse._id);
      expect(course).toBeDefined();
    });
  });
});