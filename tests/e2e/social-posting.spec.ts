import { test, expect } from '@playwright/test';
import { login, TEST_USERS } from './helpers/auth';

test.describe('Social Posting E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
  });

  test('Schedule post to multiple platforms', async ({ page }) => {
    // Login as client
    await login(page, TEST_USERS.client);

    // Navigate to deliverable
    await page.goto('/deliverables');
    await page.click('[data-testid="deliverable-card"]:first-child');

    // Click "Schedule Post" button
    await page.click('button:has-text("Schedule Post"), button:has-text("Share to Social")');

    // Wait for schedule modal
    await page.waitForSelector('[role="dialog"]');
    await expect(page.locator('text=Schedule Post')).toBeVisible();

    // Select TikTok
    await page.selectOption('select[name="platform"]', 'tiktok');

    // Set date and time
    await page.fill('input[name="scheduled_date"], input[type="date"]', '2026-03-20');
    await page.fill('input[name="scheduled_time"], input[type="time"]', '14:30');

    // Enter caption
    await page.fill('textarea[name="caption"]', 'Check out our latest video! 🚀 #viral #trending #fyp');

    // Submit
    await page.click('button:has-text("Schedule")');

    // Wait for success
    await expect(page.locator('text=Post scheduled')).toBeVisible({ timeout: 5000 });

    // Schedule to Instagram
    await page.click('button:has-text("Schedule Post")');
    await page.waitForSelector('[role="dialog"]');

    await page.selectOption('select[name="platform"]', 'instagram');
    await page.fill('input[type="date"]', '2026-03-20');
    await page.fill('input[type="time"]', '14:45');
    await page.fill('textarea[name="caption"]', 'New video alert! Link in bio 💎 #newvideo #content');

    await page.click('button:has-text("Schedule")');
    await expect(page.locator('text=Post scheduled')).toBeVisible({ timeout: 5000 });

    // Verify both posts appear in scheduled posts list
    await page.click('button:has-text("View Scheduled Posts"), text=Scheduled Posts');

    await page.waitForSelector('[data-testid="scheduled-posts-list"]');

    // Verify TikTok post
    await expect(page.locator('[data-testid="scheduled-post"]:has-text("TikTok")')).toBeVisible();

    // Verify Instagram post
    await expect(page.locator('[data-testid="scheduled-post"]:has-text("Instagram")')).toBeVisible();

    // Verify scheduled times
    await expect(page.locator('text=2026-03-20')).toHaveCount(2);
  });

  test('Cancel scheduled post', async ({ page }) => {
    // Login as client
    await login(page, TEST_USERS.client);

    // Navigate to scheduled posts
    await page.goto('/social-posts');
    await page.waitForLoadState('networkidle');

    // Filter to scheduled posts
    await page.click('button:has-text("Scheduled"), [data-filter="scheduled"]');

    // Wait for posts to load
    await page.waitForSelector('[data-testid="scheduled-post"]', { timeout: 5000 });

    // Click on first scheduled post
    await page.click('[data-testid="scheduled-post"]:first-child');

    // Wait for post details
    await page.waitForSelector('[data-testid="post-details"]');

    // Click cancel button
    await page.click('button:has-text("Cancel Post")');

    // Confirm cancellation
    await page.waitForSelector('[role="dialog"]');
    await page.click('button:has-text("Confirm"), button:has-text("Yes, Cancel")');

    // Wait for success
    await expect(page.locator('text=Post cancelled')).toBeVisible({ timeout: 5000 });

    // Verify status updated
    await expect(page.locator('text=Cancelled')).toBeVisible();

    // Verify post no longer in scheduled list
    await page.goto('/social-posts');
    await page.click('[data-filter="scheduled"]');

    // The cancelled post should not appear
    // (or should appear in cancelled filter)
    await page.click('[data-filter="cancelled"]');
    await expect(page.locator('[data-testid="scheduled-post"]').first()).toBeVisible();
  });
});
