const User = require('../models/userModel');
const Course = require('../models/courseModel');
const { createAndSendNotification } = require('./notificationSocketService');

const progressUpdateThrottle = new Map();
const THROTTLE_INTERVAL = 5000; // 5 seconds

const registerProgressEvents = (io, socket) => {
  // Join course progress room for real-time updates
  socket.on('progress:join_course', async (data) => {
    try {
      const { courseId } = data;
      const userId = socket.user._id;
      
      // Verify user is enrolled in the course
      const user = await User.findById(userId);
      const enrollment = user.enrolledCourses.find(e => e.course.toString() === courseId);
      
      if (!enrollment) {
        return socket.emit('error', { message: 'Not enrolled in this course' });
      }
      
      socket.join(`course:${courseId}:progress`);
      socket.join(`user:${userId}:progress`);
      
      // Send current progress
      socket.emit('progress:current', {
        courseId,
        progress: enrollment.progress,
        lessonProgress: enrollment.lessonProgress,
        lastAccessed: enrollment.lastAccessed
      });
      
    } catch (error) {
      console.error('Error joining course progress:', error);
      socket.emit('error', { message: 'Failed to join course progress' });
    }
  });
  
  // Update lesson progress
  socket.on('progress:update', async (data) => {
    try {
      const { courseId, sectionIndex, lessonIndex, timeSpent, lastPosition, completed } = data;
      const userId = socket.user._id;
      
      // Throttle updates
      const throttleKey = `${userId}:${courseId}:${sectionIndex}:${lessonIndex}`;
      const lastUpdate = progressUpdateThrottle.get(throttleKey);
      const now = Date.now();
      
      if (lastUpdate && (now - lastUpdate) < THROTTLE_INTERVAL) {
        return; // Skip update if too soon
      }
      progressUpdateThrottle.set(throttleKey, now);
      
      const user = await User.findById(userId);
      const enrollmentIndex = user.enrolledCourses.findIndex(e => e.course.toString() === courseId);
      
      if (enrollmentIndex === -1) {
        return socket.emit('error', { message: 'Not enrolled in this course' });
      }
      
      const enrollment = user.enrolledCourses[enrollmentIndex];
      
      // Find or create lesson progress
      let lessonProgress = enrollment.lessonProgress.find(
        lp => lp.sectionIndex === sectionIndex && lp.lessonIndex === lessonIndex
      );
      
      if (!lessonProgress) {
        lessonProgress = {
          sectionIndex,
          lessonIndex,
          completed: false,
          timeSpent: 0,
          lastPosition: 0
        };
        enrollment.lessonProgress.push(lessonProgress);
        lessonProgress = enrollment.lessonProgress[enrollment.lessonProgress.length - 1];
      }
      
      // Update lesson progress
      if (timeSpent) {
        lessonProgress.timeSpent += timeSpent;
      }
      if (lastPosition !== undefined) {
        lessonProgress.lastPosition = lastPosition;
      }
      if (completed && !lessonProgress.completed) {
        lessonProgress.completed = true;
        lessonProgress.completedAt = new Date();
      }
      
      enrollment.lastAccessed = new Date();
      
      // Calculate overall progress
      const course = await Course.findById(courseId);
      const totalLessons = course.sections.reduce((total, section) => total + section.lessons.length, 0);
      const completedLessons = enrollment.lessonProgress.filter(lp => lp.completed).length;
      enrollment.progress = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
      
      await user.save();
      
      // Broadcast progress update
      io.to(`user:${userId}:progress`).emit('progress:updated', {
        courseId,
        lessonProgress: {
          sectionIndex,
          lessonIndex,
          completed: lessonProgress.completed,
          completedAt: lessonProgress.completedAt,
          timeSpent: lessonProgress.timeSpent,
          lastPosition: lessonProgress.lastPosition
        },
        overallProgress: enrollment.progress
      });
      
      // If course completed, send notification and achievement
      if (enrollment.progress === 100) {
        await handleCourseCompletion(io, userId, courseId, course);
      }
      
      // Check for progress milestones
      await checkProgressMilestones(io, userId, enrollment.progress, course.title);
      
    } catch (error) {
      console.error('Error updating progress:', error);
      socket.emit('error', { message: 'Failed to update progress' });
    }
  });
  
  // Mark lesson complete
  socket.on('progress:complete_lesson', async (data) => {
    try {
      const { courseId, sectionIndex, lessonIndex } = data;
      const userId = socket.user._id;
      
      const user = await User.findById(userId);
      const enrollmentIndex = user.enrolledCourses.findIndex(e => e.course.toString() === courseId);
      
      if (enrollmentIndex === -1) {
        return socket.emit('error', { message: 'Not enrolled in this course' });
      }
      
      const enrollment = user.enrolledCourses[enrollmentIndex];
      
      // Find or create lesson progress
      let lessonProgress = enrollment.lessonProgress.find(
        lp => lp.sectionIndex === sectionIndex && lp.lessonIndex === lessonIndex
      );
      
      if (!lessonProgress) {
        lessonProgress = {
          sectionIndex,
          lessonIndex,
          completed: true,
          completedAt: new Date(),
          timeSpent: 0,
          lastPosition: 0
        };
        enrollment.lessonProgress.push(lessonProgress);
      } else if (!lessonProgress.completed) {
        lessonProgress.completed = true;
        lessonProgress.completedAt = new Date();
      }
      
      enrollment.lastAccessed = new Date();
      
      // Calculate overall progress
      const course = await Course.findById(courseId);
      const totalLessons = course.sections.reduce((total, section) => total + section.lessons.length, 0);
      const completedLessons = enrollment.lessonProgress.filter(lp => lp.completed).length;
      enrollment.progress = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
      
      await user.save();
      
      // Broadcast completion
      io.to(`user:${userId}:progress`).emit('progress:lesson_completed', {
        courseId,
        sectionIndex,
        lessonIndex,
        overallProgress: enrollment.progress,
        completedLessons,
        totalLessons
      });
      
      // If course completed, send notification and achievement
      if (enrollment.progress === 100) {
        await handleCourseCompletion(io, userId, courseId, course);
      }
      
    } catch (error) {
      console.error('Error completing lesson:', error);
      socket.emit('error', { message: 'Failed to mark lesson as complete' });
    }
  });
  
  // Get progress for all enrolled courses
  socket.on('progress:get_all', async () => {
    try {
      const userId = socket.user._id;
      const user = await User.findById(userId)
        .populate('enrolledCourses.course', 'title coverImage totalLessons totalDuration');
      
      const progressData = user.enrolledCourses.map(enrollment => ({
        course: enrollment.course,
        progress: enrollment.progress,
        completed: enrollment.completed,
        lastAccessed: enrollment.lastAccessed,
        completedLessons: enrollment.lessonProgress.filter(lp => lp.completed).length,
        totalLessons: enrollment.course.totalLessons
      }));
      
      socket.emit('progress:all', progressData);
      
    } catch (error) {
      console.error('Error getting all progress:', error);
      socket.emit('error', { message: 'Failed to get progress' });
    }
  });
  
  // Clear throttle on disconnect
  socket.on('disconnect', () => {
    progressUpdateThrottle.forEach((_, key) => {
      if (key.startsWith(socket.user._id)) {
        progressUpdateThrottle.delete(key);
      }
    });
  });
};

// Handle course completion
const handleCourseCompletion = async (io, userId, courseId, course) => {
  // Add achievement
  const user = await User.findById(userId);
  user.achievements.push({
    title: 'Course Completed',
    description: `Completed the course "${course.title}"`,
    badge: '🎓',
    dateEarned: new Date()
  });
  await user.save();
  
  // Send notification
  await createAndSendNotification(io, {
    recipient: userId,
    type: 'course_completed',
    title: 'Course Completed! 🎉',
    message: `Congratulations! You have completed "${course.title}"`,
    actionUrl: `/my-learning/${courseId}`,
    priority: 'high',
    data: { courseId }
  });
  
  // Broadcast achievement
  io.to(`user:${userId}:progress`).emit('progress:course_completed', {
    courseId,
    courseTitle: course.title,
    achievement: {
      title: 'Course Completed',
      badge: '🎓'
    }
  });
};

// Check progress milestones
const checkProgressMilestones = async (io, userId, progress, courseTitle) => {
  const milestones = [25, 50, 75];
  
  for (const milestone of milestones) {
    if (progress === milestone) {
      await createAndSendNotification(io, {
        recipient: userId,
        type: 'progress_milestone',
        title: `${milestone}% Complete! 📊`,
        message: `Great progress! You've completed ${milestone}% of "${courseTitle}"`,
        priority: 'normal',
        data: { progress: milestone }
      });
      break;
    }
  }
};

module.exports = { registerProgressEvents };
