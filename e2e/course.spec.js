const { test, expect } = require('@playwright/test');

test.describe('Course Management Flow', () => {
  const instructorEmail = 'instructor@example.com';
  const instructorPassword = 'password123';

  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.waitForLoadState('networkidle');
    await page.fill('[data-testid="email-input"]', instructorEmail);
    await page.fill('[data-testid="password-input"]', instructorPassword);
    await page.click('[data-testid="login-button"]');
    await expect(page.locator('[data-testid="dashboard"]')).toBeVisible({ timeout: 10000 });
  });

  test('should create a new course as instructor', async ({ page }) => {
    await test.step('Navigate to create course page', async () => {
      await page.click('[data-testid="create-course-link"]');
      await expect(page).toHaveURL(/.*\/create-course/);
    });

    await test.step('Fill course details', async () => {
      const timestamp = Date.now();
      await page.fill('[data-testid="course-title"]', `Playwright Test Course ${timestamp}`);
      await page.fill('[data-testid="course-description"]', 'A comprehensive test course');
      await page.selectOption('[data-testid="course-category"]', 'Programming');
      await page.selectOption('[data-testid="course-level"]', 'Beginner');
      await page.fill('[data-testid="course-price"]', '49.99');
    });

    await test.step('Save course', async () => {
      await page.click('[data-testid="save-course"]');
      await page.waitForLoadState('networkidle');
    });

    await test.step('Verify course creation', async () => {
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
      await expect(page.locator('[data-testid="course-title"]')).toContainText('Playwright Test Course');
    });
  });

  test('should add sections and lessons to a course', async ({ page }) => {
    await test.step('Navigate to course editor', async () => {
      await page.click('[data-testid="my-courses-link"]');
      await page.waitForLoadState('networkidle');
      
      const courseCard = page.locator('[data-testid="course-card"]').first();
      if (await courseCard.isVisible()) {
        await courseCard.click();
      } else {
        await page.click('[data-testid="create-course-link"]');
        await page.fill('[data-testid="course-title"]', 'Course with Lessons');
        await page.fill('[data-testid="course-description"]', 'Testing lessons');
        await page.click('[data-testid="save-course"]');
      }
      await page.waitForLoadState('networkidle');
    });

    await test.step('Add a new section', async () => {
      await page.click('[data-testid="add-section"]');
      await page.fill('[data-testid="section-title"]', 'Introduction');
      await page.click('[data-testid="save-section"]');
      await page.waitForLoadState('networkidle');
    });

    await test.step('Add a lesson to the section', async () => {
      await page.click('[data-testid="add-lesson"]');
      await page.fill('[data-testid="lesson-title"]', 'Getting Started');
      await page.fill('[data-testid="lesson-content"]', 'Welcome to this course!');
      await page.selectOption('[data-testid="lesson-type"]', 'video');
      await page.fill('[data-testid="lesson-duration"]', '15');
      await page.click('[data-testid="save-lesson"]');
      await page.waitForLoadState('networkidle');
    });

    await test.step('Verify lesson was added', async () => {
      await expect(page.locator('[data-testid="lesson-getting-started"]')).toBeVisible();
    });
  });

  test('should publish a course', async ({ page }) => {
    await test.step('Navigate to course', async () => {
      await page.click('[data-testid="my-courses-link"]');
      await page.waitForLoadState('networkidle');
      
      const courseCard = page.locator('[data-testid="course-card"]').first();
      await courseCard.click();
      await page.waitForLoadState('networkidle');
    });

    await test.step('Publish the course', async () => {
      await page.click('[data-testid="publish-course"]');
      await page.waitForLoadState('networkidle');
    });

    await test.step('Verify course is published', async () => {
      await expect(page.locator('[data-testid="publish-success"]')).toBeVisible();
      await expect(page.locator('[data-testid="course-status"]')).toContainText('Published');
    });
  });

  test('should delete a course', async ({ page }) => {
    await test.step('Navigate to course', async () => {
      await page.click('[data-testid="my-courses-link"]');
      await page.waitForLoadState('networkidle');
    });

    await test.step('Delete a course', async () => {
      const courseCard = page.locator('[data-testid="course-card"]').first();
      await courseCard.hover();
      await courseCard.locator('[data-testid="delete-course"]').click();
      
      // Handle confirmation dialog
      await page.on('dialog', async dialog => {
        await dialog.accept();
      });
      await page.waitForLoadState('networkidle');
    });

    await test.step('Verify course deletion', async () => {
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
    });
  });
});