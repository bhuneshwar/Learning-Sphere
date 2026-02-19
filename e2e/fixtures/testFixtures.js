const { test, expect } = require('@playwright/test');
const { randomUUID } = require('crypto');

class TestFixtures {
  constructor(page) {
    this.page = page;
  }

  async login(email = 'test@example.com', password = 'password123') {
    await this.page.goto('/login');
    await this.page.waitForLoadState('networkidle');
    
    await this.page.fill('[data-testid="email-input"]', email);
    await this.page.fill('[data-testid="password-input"]', password);
    await this.page.click('[data-testid="login-button"]');
    
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForSelector('[data-testid="dashboard"]', { timeout: 10000 });
  }

  async register(userData = {}) {
    const defaultUser = {
      firstName: 'E2E',
      lastName: 'Test',
      email: `test-${randomUUID()}@example.com`,
      password: 'TestPassword123',
      role: 'Learner',
      ...userData
    };

    await this.page.goto('/register');
    await this.page.waitForLoadState('networkidle');
    
    await this.page.fill('[data-testid="firstName-input"]', defaultUser.firstName);
    await this.page.fill('[data-testid="lastName-input"]', defaultUser.lastName);
    await this.page.fill('[data-testid="email-input"]', defaultUser.email);
    await this.page.fill('[data-testid="password-input"]', defaultUser.password);
    await this.page.selectOption('[data-testid="role-select"]', defaultUser.role);
    
    await this.page.click('[data-testid="register-button"]');
    await this.page.waitForLoadState('networkidle');
    
    return defaultUser;
  }

  async createCourse(courseData = {}) {
    await this.login('instructor@example.com', 'password123');
    
    const defaultCourse = {
      title: 'E2E Test Course',
      description: 'This is a test course created during E2E testing',
      category: 'Programming',
      level: 'Beginner',
      price: 0,
      ...courseData
    };

    await this.page.goto('/create-course');
    await this.page.waitForLoadState('networkidle');
    
    await this.page.fill('[data-testid="course-title"]', defaultCourse.title);
    await this.page.fill('[data-testid="course-description"]', defaultCourse.description);
    await this.page.selectOption('[data-testid="course-category"]', defaultCourse.category);
    await this.page.selectOption('[data-testid="course-level"]', defaultCourse.level);
    await this.page.fill('[data-testid="course-price"]', defaultCourse.price.toString());
    
    await this.page.click('[data-testid="save-course"]');
    await this.page.waitForLoadState('networkidle');
    
    return defaultCourse;
  }

  async takeScreenshot(name) {
    await this.page.screenshot({ 
      path: `test-results/screenshots/${name}.png`,
      fullPage: true 
    });
  }

  async waitForNetworkIdle(timeout = 3000) {
    await this.page.waitForLoadState('networkidle', { timeout });
  }

  async expectElementVisible(selector, timeout = 5000) {
    await expect(this.page.locator(selector)).toBeVisible({ timeout });
  }

  async expectElementHasText(selector, text, timeout = 5000) {
    await expect(this.page.locator(selector)).toContainText(text, { timeout });
  }

  async expectURLContains(path, timeout = 5000) {
    await expect(this.page).toHaveURL(new RegExp(path), { timeout });
  }

  async dismissNotifications() {
    try {
      await this.page.click('[data-testid="notification-close"]', { timeout: 1000 });
    } catch {
      // Notification might not exist
    }
  }

  async setViewport(width = 1920, height = 1080) {
    await this.page.setViewportSize({ width, height });
  }
}

// Make fixtures available globally
test.beforeEach(async ({ page }) => {
  page.testFixtures = new TestFixtures(page);
});

module.exports = TestFixtures;