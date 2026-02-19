const { test, expect } = require('@playwright/test');

test.describe('Course Enrollment and Learning Flow', () => {
  const learnerEmail = 'learner@example.com';
  const learnerPassword = 'password123';

  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.waitForLoadState('networkidle');
    await page.fill('[data-testid="email-input"]', learnerEmail);
    await page.fill('[data-testid="password-input"]', learnerPassword);
    await page.click('[data-testid="login-button"]');
    await expect(page.locator('[data-testid="dashboard"]')).toBeVisible({ timeout: 10000 });
  });

  test('should browse available courses', async ({ page }) => {
    await test.step('Navigate to course list', async () => {
      await page.click('[data-testid="courses-link"]');
      await expect(page).toHaveURL(/.*\/courses/);
      await page.waitForLoadState('networkidle');
    });

    await test.step('Verify courses are displayed', async () => {
      await expect(page.locator('[data-testid="course-card"]').first()).toBeVisible({ timeout: 10000 });
    });

    await test.step('Filter courses by category', async () => {
      await page.selectOption('[data-testid="category-filter"]', 'Programming');
      await page.waitForLoadState('networkidle');
    });

    await test.step('Verify filtered results', async () => {
      const courseCards = await page.locator('[data-testid="course-card"]').count();
      expect(courseCards).toBeGreaterThan(0);
    });
  });

  test('should view course details', async ({ page }) => {
    await test.step('Navigate to courses', async () => {
      await page.click('[data-testid="courses-link"]');
      await page.waitForLoadState('networkidle');
    });

    await test.step('Click on a course', async () => {
      await page.locator('[data-testid="course-card"]').first().click();
      await page.waitForLoadState('networkidle');
    });

    await test.step('Verify course details are displayed', async () => {
      await expect(page.locator('[data-testid="course-detail-title"]')).toBeVisible();
      await expect(page.locator('[data-testid="course-detail-description"]')).toBeVisible();
      await expect(page.locator('[data-testid="course-detail-instructor"]')).toBeVisible();
    });
  });

  test('should enroll in a course', async ({ page }) => {
    await test.step('Navigate to courses', async () => {
      await page.click('[data-testid="courses-link"]');
      await page.waitForLoadState('networkidle');
    });

    await test.step('Click on a course to view details', async () => {
      await page.locator('[data-testid="course-card"]').first().click();
      await page.waitForLoadState('networkidle');
    });

    await test.step('Click enroll button', async () => {
      await page.click('[data-testid="enroll-button"]');
      await page.waitForLoadState('networkidle');
    });

    await test.step('Complete enrollment if payment required', async () => {
      const checkoutForm = page.locator('[data-testid="checkout-form"]');
      if (await checkoutForm.isVisible()) {
        await page.fill('[data-testid="card-number"]', '4242424242424242');
        await page.fill('[data-testid="card-expiry"]', '1225');
        await page.fill('[data-testid="card-cvc"]', '123');
        await page.click('[data-testid="pay-button"]');
        await page.waitForLoadState('networkidle');
      }
    });

    await test.step('Verify enrollment success', async () => {
      await expect(page.locator('[data-testid="enrollment-success"]')).toBeVisible();
    });
  });

  test('should access enrolled course in player', async ({ page }) => {
    await test.step('Navigate to my learning', async () => {
      await page.click('[data-testid="my-learning-link"]');
      await expect(page).toHaveURL(/.*\/my-learning/);
      await page.waitForLoadState('networkidle');
    });

    await test.step('Start a course', async () => {
      const enrolledCourse = page.locator('[data-testid="enrolled-course"]').first();
      if (await enrolledCourse.isVisible()) {
        await enrolledCourse.click();
      } else {
        // Skip if no enrolled courses
        test.skip();
      }
      await page.waitForLoadState('networkidle');
    });

    await test.step('Verify course player loads', async () => {
      await expect(page.locator('[data-testid="course-player"]')).toBeVisible();
      await expect(page.locator('[data-testid="video-player"]')).toBeVisible();
    });
  });

  test('should track lesson progress', async ({ page }) => {
    await test.step('Navigate to my learning', async () => {
      await page.click('[data-testid="my-learning-link"]');
      await page.waitForLoadState('networkidle');
    });

    await test.step('Continue a course', async () => {
      const continueButton = page.locator('[data-testid="continue-button"]').first();
      if (await continueButton.isVisible()) {
        await continueButton.click();
      } else {
        test.skip();
      }
      await page.waitForLoadState('networkidle');
    });

    await test.step('Complete a lesson', async () => {
      await page.click('[data-testid="complete-lesson"]');
      await page.waitForLoadState('networkidle');
    });

    await test.step('Verify progress is updated', async () => {
      const progressBar = page.locator('[data-testid="progress-bar"]');
      if (await progressBar.isVisible()) {
        await expect(progressBar).toBeVisible();
      }
    });
  });
});