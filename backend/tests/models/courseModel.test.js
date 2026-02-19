const Course = require('../../../src/models/courseModel');
const User = require('../../../src/models/userModel');
const { createTestCourse, createTestInstructor } = require('../../fixtures/testFixtures');

describe('Course Model', () => {
  let instructor;

  beforeEach(async () => {
    instructor = await createTestInstructor();
  });

  describe('Course Creation', () => {
    it('should create a course with valid data', async () => {
      const course = await createTestCourse(instructor);
      
      expect(course._id).toBeDefined();
      expect(course.title).toBe('Test Course');
      expect(course.description).toBe('A test course description');
      expect(course.instructor).toEqual(instructor._id);
      expect(course.category).toBe('Programming');
      expect(course.level).toBe('Beginner');
      expect(course.price).toBe(49.99);
      expect(course.isPublished).toBe(false);
      expect(course.sections).toHaveLength(1);
    });

    it('should require title and description', async () => {
      await expect(
        Course.create({ instructor: instructor._id })
      ).rejects.toThrow();
    });

    it('should require valid instructor reference', async () => {
      await expect(
        Course.create({
          title: 'Test Course',
          description: 'Description',
          instructor: 'invalid-id'
        })
      ).rejects.toThrow();
    });
  });

  describe('Course Sections', () => {
    it('should allow sections with lessons', async () => {
      const courseData = {
        title: 'Advanced Course',
        description: 'Advanced course description',
        instructor: instructor._id,
        sections: [
          {
            title: 'Section 1',
            lessons: [
              {
                title: 'Lesson 1',
                content: 'Lesson content',
                type: 'video',
                duration: 30
              },
              {
                title: 'Lesson 2',
                content: 'Text content',
                type: 'text',
                duration: 15
              }
            ]
          }
        ]
      };

      const course = await Course.create(courseData);
      expect(course.sections).toHaveLength(1);
      expect(course.sections[0].lessons).toHaveLength(2);
      expect(course.sections[0].lessons[0].type).toBe('video');
    });

    it('should calculate total course duration from lessons', async () => {
      const courseData = {
        title: 'Duration Test Course',
        description: 'Testing duration calculation',
        instructor: instructor._id,
        sections: [
          {
            title: 'Section 1',
            lessons: [
              { title: 'Lesson 1', content: 'Content', type: 'video', duration: 10 },
              { title: 'Lesson 2', content: 'Content', type: 'video', duration: 20 }
            ]
          },
          {
            title: 'Section 2',
            lessons: [
              { title: 'Lesson 3', content: 'Content', type: 'video', duration: 15 }
            ]
          }
        ]
      };

      const course = await Course.create(courseData);
      const totalDuration = course.sections.reduce((total, section) => {
        return total + section.lessons.reduce((sectionTotal, lesson) => {
          return sectionTotal + (lesson.duration || 0);
        }, 0);
      }, 0);

      expect(totalDuration).toBe(45);
    });
  });

  describe('Course Pricing', () => {
    it('should handle free courses', async () => {
      const course = await createTestCourse(instructor, { price: 0 });
      expect(course.price).toBe(0);
      expect(course.isFree).toBe(true);
    });

    it('should handle paid courses', async () => {
      const course = await createTestCourse(instructor, { price: 99.99 });
      expect(course.price).toBe(99.99);
      expect(course.isFree).toBe(false);
    });

    it('should validate price is not negative', async () => {
      await expect(
        createTestCourse(instructor, { price: -10 })
      ).rejects.toThrow();
    });
  });

  describe('Course Status', () => {
    it('should be unpublished by default', async () => {
      const course = await createTestCourse(instructor);
      expect(course.isPublished).toBe(false);
      expect(course.publishedAt).toBeUndefined();
    });

    it('should set publishedAt when published', async () => {
      const course = await createTestCourse(instructor);
      course.isPublished = true;
      course.publishedAt = new Date();
      await course.save();

      const updatedCourse = await Course.findById(course._id);
      expect(updatedCourse.isPublished).toBe(true);
      expect(updatedCourse.publishedAt).toBeDefined();
    });
  });

  describe('Course Enrollment', () => {
    it('should track enrollment count', async () => {
      const course = await createTestCourse(instructor);
      expect(course.enrollmentCount).toBe(0);

      course.enrollmentCount = 5;
      await course.save();

      const updatedCourse = await Course.findById(course._id);
      expect(updatedCourse.enrollmentCount).toBe(5);
    });
  });

  describe('Course Ratings and Reviews', () => {
    it('should handle ratings and reviews', async () => {
      const course = await createTestCourse(instructor);
      
      const review = {
        user: instructor._id,
        rating: 5,
        comment: 'Great course!',
        date: new Date()
      };

      course.reviews.push(review);
      await course.save();

      const updatedCourse = await Course.findById(course._id);
      expect(updatedCourse.reviews).toHaveLength(1);
      expect(updatedCourse.reviews[0].rating).toBe(5);
    });

    it('should calculate average rating', async () => {
      const course = await createTestCourse(instructor);
      
      course.reviews = [
        { user: instructor._id, rating: 4, comment: 'Good' },
        { user: instructor._id, rating: 5, comment: 'Excellent' }
      ];
      
      await course.save();

      const updatedCourse = await Course.findById(course._id);
      const averageRating = updatedCourse.reviews.reduce((sum, review) => {
        return sum + review.rating;
      }, 0) / updatedCourse.reviews.length;

      expect(averageRating).toBe(4.5);
    });
  });

  describe('Course Media', () => {
    it('should handle cover images', async () => {
      const course = await createTestCourse(instructor, {
        coverImage: 'https://example.com/cover.jpg'
      });

      expect(course.coverImage).toBe('https://example.com/cover.jpg');
    });

    it('should handle course resources', async () => {
      const course = await createTestCourse(instructor, {
        resources: [
          {
            title: 'Course PDF',
            type: 'pdf',
            url: 'https://example.com/course.pdf',
            description: 'Course materials'
          }
        ]
      });

      expect(course.resources).toHaveLength(1);
      expect(course.resources[0].title).toBe('Course PDF');
    });
  });

  describe('Course Categories and Levels', () => {
    it('should validate category', async () => {
      await expect(
        createTestCourse(instructor, { category: 'InvalidCategory' })
      ).rejects.toThrow();
    });

    it('should allow valid categories', async () => {
      const categories = ['Programming', 'Design', 'Business', 'Marketing'];
      
      for (const category of categories) {
        const course = await createTestCourse(instructor, { category });
        expect(course.category).toBe(category);
      }
    });

    it('should validate course level', async () => {
      await expect(
        createTestCourse(instructor, { level: 'ExpertPlus' })
      ).rejects.toThrow();
    });

    it('should allow valid levels', async () => {
      const levels = ['Beginner', 'Intermediate', 'Advanced'];
      
      for (const level of levels) {
        const course = await createTestCourse(instructor, { level });
        expect(course.level).toBe(level);
      }
    });
  });
});