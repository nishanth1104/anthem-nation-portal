import { test, expect } from '@playwright/test';
import { login, TEST_USERS } from './helpers/auth';

test.describe('Analytics E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
  });

  test('View analytics dashboard and filter by date range', async ({ page }) => {
    // Login as admin
    await login(page, TEST_USERS.admin);

    // Navigate to analytics
    await page.goto('/admin/analytics');
    await page.waitForLoadState('networkidle');

    // Wait for dashboard to load
    await page.waitForSelector('[data-testid="analytics-dashboard"]', { timeout: 5000 });

    // Verify key metrics are displayed
    await expect(page.locator('[data-testid="total-views"]')).toBeVisible();
    await expect(page.locator('[data-testid="total-engagement"]')).toBeVisible();
    await expect(page.locator('[data-testid="engagement-rate"]')).toBeVisible();

    // Verify charts are rendered
    await expect(page.locator('[data-testid="views-chart"]')).toBeVisible();
    await expect(page.locator('[data-testid="engagement-chart"]')).toBeVisible();

    // Open date range picker
    await page.click('[data-testid="date-range-picker"], button:has-text("Date Range")');

    // Wait for date picker
    await page.waitForSelector('[data-testid="date-picker-popover"]');

    // Select "Last 30 Days"
    await page.click('button:has-text("Last 30 Days")');

    // Or select custom range
    // await page.click('button:has-text("Custom Range")');
    // await page.fill('input[name="start_date"]', '2026-02-01');
    // await page.fill('input[name="end_date"]', '2026-02-28');

    // Apply filter
    await page.click('button:has-text("Apply")');

    // Wait for data to reload
    await page.waitForLoadState('networkidle');

    // Verify charts updated
    await page.waitForTimeout(1000);

    // Check that date range is reflected in UI
    await expect(page.locator('text=Last 30 Days')).toBeVisible();

    // Verify platform breakdown
    await page.click('[data-tab="platforms"], button:has-text("By Platform")');

    // Wait for platform chart
    await page.waitForSelector('[data-testid="platform-chart"]');

    // Verify platforms are listed
    await expect(page.locator('text=TikTok')).toBeVisible();
    await expect(page.locator('text=Instagram')).toBeVisible();
    await expect(page.locator('text=YouTube')).toBeVisible();

    // View top performing posts
    await page.click('[data-tab="top-posts"], button:has-text("Top Posts")');

    // Wait for top posts list
    await page.waitForSelector('[data-testid="top-posts-list"]');

    // Verify posts are shown with metrics
    const firstPost = page.locator('[data-testid="post-item"]').first();
    await expect(firstPost).toBeVisible();
    await expect(firstPost.locator('[data-testid="post-views"]')).toBeVisible();
    await expect(firstPost.locator('[data-testid="post-engagement"]')).toBeVisible();

    // Export analytics data
    await page.click('button:has-text("Export"), [data-action="export-analytics"]');

    // Wait for download to start (if applicable)
    // const download = await page.waitForEvent('download');
    // expect(download.suggestedFilename()).toContain('analytics');

    // Or verify export modal
    await page.waitForSelector('[role="dialog"]');
    await expect(page.locator('text=Export Analytics')).toBeVisible();

    // Select format
    await page.click('button:has-text("CSV"), [data-format="csv"]');

    // Confirm export
    await page.click('button:has-text("Download")');

    // Wait for success message
    await expect(page.locator('text=Export started, text=Download ready')).toBeVisible({ timeout: 10000 });
  });
});
