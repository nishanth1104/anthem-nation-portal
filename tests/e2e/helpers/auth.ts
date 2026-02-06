import { Page } from '@playwright/test';

export interface TestUser {
  email: string;
  password: string;
  role: 'client' | 'editor' | 'admin';
}

export const TEST_USERS: Record<string, TestUser> = {
  client: {
    email: 'client@test.com',
    password: 'Test123!',
    role: 'client',
  },
  editor: {
    email: 'editor@test.com',
    password: 'Test123!',
    role: 'editor',
  },
  admin: {
    email: 'admin@test.com',
    password: 'Test123!',
    role: 'admin',
  },
};

/**
 * Login helper for E2E tests
 * Handles authentication flow through Logto
 */
export async function login(page: Page, user: TestUser) {
  // Navigate to the appropriate portal
  const baseUrl = user.role === 'client' ? '/' : '/admin';
  await page.goto(baseUrl);

  // Wait for login redirect or button
  await page.waitForLoadState('networkidle');

  // Check if already logged in
  const isLoggedIn = await page.locator('[data-testid="user-menu"]').isVisible().catch(() => false);

  if (isLoggedIn) {
    return;
  }

  // Click login button if present
  const loginButton = page.locator('button:has-text("Sign In"), button:has-text("Login")').first();
  if (await loginButton.isVisible({ timeout: 2000 }).catch(() => false)) {
    await loginButton.click();
  }

  // Wait for Logto redirect or login form
  await page.waitForLoadState('networkidle');

  // Fill in credentials (adjust selectors based on your Logto configuration)
  await page.fill('input[name="email"], input[type="email"]', user.email);
  await page.fill('input[name="password"], input[type="password"]', user.password);

  // Submit login form
  await page.click('button[type="submit"]');

  // Wait for redirect back to app
  await page.waitForURL(baseUrl, { timeout: 10000 });
  await page.waitForLoadState('networkidle');

  // Verify login successful
  await page.waitForSelector('[data-testid="user-menu"]', { timeout: 5000 });
}

/**
 * Logout helper for E2E tests
 */
export async function logout(page: Page) {
  // Click user menu
  await page.click('[data-testid="user-menu"]');

  // Click logout
  await page.click('text=Logout, text=Sign Out');

  // Wait for redirect
  await page.waitForLoadState('networkidle');
}
