import { test, expect } from '@playwright/test';
import { login, TEST_USERS } from './helpers/auth';

test.describe('Calendar E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
  });

  test('Create calendar entry and drag to different date', async ({ page }) => {
    // Login as client
    await login(page, TEST_USERS.client);

    // Navigate to calendar
    await page.goto('/calendar');
    await page.waitForLoadState('networkidle');

    // Wait for calendar grid to load
    await page.waitForSelector('[data-testid="calendar-grid"]', { timeout: 5000 });

    // Click on a date to create new entry
    const targetDate = page.locator('[data-date="2026-03-15"]').first();
    await targetDate.click();

    // Wait for create entry modal
    await page.waitForSelector('[role="dialog"]');
    await expect(page.locator('text=Create Calendar Entry')).toBeVisible();

    // Fill in entry details
    await page.fill('input[name="title"]', 'Spring Campaign Launch');
    await page.fill('textarea[name="notes"]', 'Major product launch video');
    await page.selectOption('select[name="status"]', 'planned');

    // Save entry
    await page.click('button:has-text("Create Entry")');

    // Wait for entry to appear on calendar
    await page.waitForSelector('text=Spring Campaign Launch');

    // Get the entry element
    const entry = page.locator('[data-testid="calendar-entry"]:has-text("Spring Campaign Launch")');
    await expect(entry).toBeVisible();

    // Drag entry to new date
    const newDate = page.locator('[data-date="2026-03-20"]').first();

    // Perform drag and drop
    await entry.dragTo(newDate);

    // Wait for update
    await page.waitForTimeout(1000); // Wait for animation/update

    // Verify entry moved to new date
    const entryOnNewDate = page.locator('[data-date="2026-03-20"] [data-testid="calendar-entry"]:has-text("Spring Campaign Launch")');
    await expect(entryOnNewDate).toBeVisible();

    // Verify entry not on old date
    const entryOnOldDate = page.locator('[data-date="2026-03-15"] [data-testid="calendar-entry"]:has-text("Spring Campaign Launch")');
    await expect(entryOnOldDate).not.toBeVisible();
  });

  test('Schedule deliverable from calendar modal', async ({ page }) => {
    // Login as client
    await login(page, TEST_USERS.client);

    // Navigate to calendar
    await page.goto('/calendar');
    await page.waitForLoadState('networkidle');

    // Click on a date
    await page.click('[data-date="2026-03-25"]');

    // Wait for modal
    await page.waitForSelector('[role="dialog"]');

    // Click "Schedule Deliverable" tab or button
    await page.click('text=Schedule Deliverable, button:has-text("Link Deliverable")');

    // Wait for deliverable selector
    await page.waitForSelector('select[name="deliverable_id"], [data-testid="deliverable-selector"]');

    // Select a deliverable
    await page.selectOption('select[name="deliverable_id"]', { index: 1 });

    // Or if using custom selector
    // await page.click('[data-testid="deliverable-selector"]');
    // await page.click('[data-testid="deliverable-option"]:first-child');

    // Set status
    await page.selectOption('select[name="status"]', 'in_progress');

    // Add notes
    await page.fill('textarea[name="notes"]', 'Video scheduled for publication');

    // Save
    await page.click('button:has-text("Schedule")');

    // Wait for success toast
    await expect(page.locator('text=Deliverable scheduled')).toBeVisible({ timeout: 5000 });

    // Verify entry appears on calendar
    const entry = page.locator('[data-date="2026-03-25"] [data-testid="calendar-entry"]').first();
    await expect(entry).toBeVisible();

    // Verify entry shows linked deliverable
    await entry.click();
    await page.waitForSelector('[data-testid="entry-details"]');
    await expect(page.locator('[data-testid="linked-deliverable"]')).toBeVisible();
  });
});
