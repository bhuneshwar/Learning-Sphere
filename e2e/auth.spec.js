const { test, expect } = require('@playwright/test');

test.describe('Authentication Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('should register a new user successfully', async ({ page }) => {
    await test.step('Navigate to register page', async () => {
      await page.click('[data-testid="register-link"]');
      await expect(page).toHaveURL(/.*\/register/);
    });

    await test.step('Fill registration form', async () => {
      const timestamp = Date.now();
      await page.fill('[data-testid="firstName-input"]', `Test${timestamp}`);
      await page.fill('[data-testid="lastName-input"]', 'User');
      await page.fill('[data-testid="email-input"]', `test${timestamp}@example.com`);
      await page.fill('[data-testid="password-input"]', 'SecurePassword123');
      await page.selectOption('[data-testid="role-select"]', 'Learner');
    });

    await test.step('Submit registration', async () => {
      await page.click('[data-testid="register-button"]');
      await page.waitForLoadState('networkidle');
    });

    await test.step('Verify registration success', async () => {
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
    });
  });

  test('should login successfully with valid credentials', async ({ page }) => {
    await test.step('Navigate to login page', async () => {
      await page.click('[data-testid="login-link"]');
      await expect(page).toHaveURL(/.*\/login/);
    });

    await test.step('Fill login form', async () => {
      await page.fill('[data-testid="email-input"]', 'learner@example.com');
      await page.fill('[data-testid="password-input"]', 'password123');
    });

    await test.step('Submit login', async () => {
      await page.click('[data-testid="login-button"]');
      await page.waitForLoadState('networkidle');
    });

    await test.step('Verify login success', async () => {
      await expect(page.locator('[data-testid="dashboard"]')).toBeVisible();
      await expect(page).toHaveURL(/.*\/dashboard/);
    });
  });

  test('should show error for invalid login credentials', async ({ page }) => {
    await test.step('Navigate to login page', async () => {
      await page.goto('/login');
    });

    await test.step('Fill invalid credentials', async () => {
      await page.fill('[data-testid="email-input"]', 'invalid@example.com');
      await page.fill('[data-testid="password-input"]', 'wrongpassword');
    });

    await test.step('Submit login and check error', async () => {
      await page.click('[data-testid="login-button"]');
      await expect(page.locator('[data-testid="error-message"]')).toBeVisible();
      await expect(page.locator('[data-testid="error-message"]'))
        .toContainText('Invalid email or password');
    });
  });

  test('should logout successfully', async ({ page }) => {
    await test.step('Login first', async () => {
      await page.goto('/login');
      await page.fill('[data-testid="email-input"]', 'learner@example.com');
      await page.fill('[data-testid="password-input"]', 'password123');
      await page.click('[data-testid="login-button"]');
      await expect(page.locator('[data-testid="dashboard"]')).toBeVisible();
    });

    await test.step('Click logout', async () => {
      await page.click('[data-testid="logout-button"]');
      await page.waitForLoadState('networkidle');
    });

    await test.step('Verify logout', async () => {
      await expect(page).toHaveURL(/.*\/login/);
      await expect(page.locator('[data-testid="login-form"]')).toBeVisible();
    });
  });

  test('should protect dashboard route when not authenticated', async ({ page }) => {
    await test.step('Navigate to protected dashboard route', async () => {
      await page.goto('/dashboard');
    });

    await test.step('Verify redirect to login', async () => {
      await expect(page).toHaveURL(/.*\/login/);
      await expect(page.locator('[data-testid="login-form"]')).toBeVisible();
    });
  });
});