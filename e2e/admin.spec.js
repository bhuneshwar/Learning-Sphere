const { test, expect } = require('@playwright/test');

test.describe('Admin Panel Flow', () => {
  const adminEmail = 'admin@example.com';
  const adminPassword = 'password123';

  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.waitForLoadState('networkidle');
    await page.fill('[data-testid="email-input"]', adminEmail);
    await page.fill('[data-testid="password-input"]', adminPassword);
    await page.click('[data-testid="login-button"]');
    await expect(page.locator('[data-testid="dashboard"]')).toBeVisible({ timeout: 10000 });
  });

  test('should access admin dashboard', async ({ page }) => {
    await test.step('Navigate to admin panel', async () => {
      await page.goto('/admin');
      await page.waitForLoadState('networkidle');
    });

    await test.step('Verify admin dashboard loads', async () => {
      await expect(page.locator('[data-testid="admin-dashboard"]')).toBeVisible();
      await expect(page.locator('[data-testid="admin-stats"]')).toBeVisible();
    });
  });

  test('should manage users', async ({ page }) => {
    await test.step('Navigate to user management', async () => {
      await page.goto('/admin/users');
      await page.waitForLoadState('networkidle');
    });

    await test.step('Verify users are displayed', async () => {
      await expect(page.locator('[data-testid="user-list"]')).toBeVisible();
      await expect(page.locator('[data-testid="user-card"]').first()).toBeVisible({ timeout: 10000 });
    });

    await test.step('View user details', async () => {
      await page.locator('[data-testid="user-card"]').first().click();
      await expect(page.locator('[data-testid="user-detail"]')).toBeVisible();
    });
  });

  test('should manage courses', async ({ page }) => {
    await test.step('Navigate to course management', async () => {
      await page.goto('/admin/courses');
      await page.waitForLoadState('networkidle');
    });

    await test.step('Verify courses are displayed', async () => {
      await expect(page.locator('[data-testid="course-list"]')).toBeVisible();
      const courseCards = await page.locator('[data-testid="course-card"]').count();
      expect(courseCards).toBeGreaterThan(0);
    });

    await test.step('Approve a course', async () => {
      const approveButton = page.locator('[data-testid="approve-course"]').first();
      if (await approveButton.isVisible()) {
        await approveButton.click();
        await page.waitForLoadState('networkidle');
        await expect(page.locator('[data-testid="approval-success"]')).toBeVisible();
      }
    });
  });

  test('should view platform analytics', async ({ page }) => {
    await test.step('Navigate to analytics', async () => {
      await page.goto('/admin/analytics');
      await page.waitForLoadState('networkidle');
    });

    await test.step('Verify analytics data is displayed', async () => {
      await expect(page.locator('[data-testid="analytics-dashboard"]')).toBeVisible();
      await expect(page.locator('[data-testid="user-stats"]')).toBeVisible();
      await expect(page.locator('[data-testid="course-stats"]')).toBeVisible();
    });
  });

  test('should handle instructor applications', async ({ page }) => {
    await test.step('Navigate to instructor applications', async () => {
      await page.goto('/admin/instructor-applications');
      await page.waitForLoadState('networkidle');
    });

    await test.step('Review pending applications', async () => {
      const pendingApplication = page.locator('[data-testid="pending-application"]').first();
      if (await pendingApplication.isVisible()) {
        await pendingApplication.click();
        await expect(page.locator('[data-testid="application-detail"]')).toBeVisible();
      }
    });

    await test.step('Approve an application', async () => {
      const approveButton = page.locator('[data-testid="approve-application"]').first();
      if (await approveButton.isVisible()) {
        await approveButton.click();
        await page.waitForLoadState('networkidle');
        await expect(page.locator('[data-testid="approval-success"]')).toBeVisible();
      }
    });
  });
});