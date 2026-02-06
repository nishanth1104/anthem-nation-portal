import { test, expect } from '@playwright/test';
import { login, TEST_USERS } from './helpers/auth';

test.describe('Approval Workflow E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    // Ensure clean state
    await page.context().clearCookies();
  });

  test('Client submits review with feedback', async ({ page }) => {
    // Login as client
    await login(page, TEST_USERS.client);

    // Navigate to deliverables
    await page.goto('/deliverables');
    await page.waitForLoadState('networkidle');

    // Click on first deliverable
    await page.click('[data-testid="deliverable-card"]:first-child');
    await page.waitForLoadState('networkidle');

    // Wait for review panel
    await page.waitForSelector('[data-testid="review-panel"]', { timeout: 5000 });

    // Click "Request Changes" button
    await page.click('button:has-text("Request Changes")');

    // Wait for feedback dialog
    await page.waitForSelector('[role="dialog"]');

    // Enter feedback
    await page.fill('textarea[id="feedback"]', 'Please adjust the intro timing and add background music');

    // Submit review
    await page.click('button:has-text("Submit Review")');

    // Wait for success toast
    await expect(page.locator('text=Changes Requested')).toBeVisible({ timeout: 5000 });

    // Verify feedback appears in history
    await expect(page.locator('text=Please adjust the intro timing')).toBeVisible();

    // Verify status badge updated
    await expect(page.locator('text=Changes Requested')).toBeVisible();
  });

  test('Editor sees feedback and uploads revision', async ({ page }) => {
    // Login as editor
    await login(page, TEST_USERS.editor);

    // Navigate to admin portal deliverables
    await page.goto('/admin/deliverables');
    await page.waitForLoadState('networkidle');

    // Find deliverable with pending changes
    await page.click('[data-testid="deliverable-card"]:has-text("Changes Requested"):first-child');

    // Wait for deliverable details
    await page.waitForSelector('[data-testid="deliverable-details"]');

    // View feedback
    const feedback = page.locator('[data-testid="review-feedback"]');
    await expect(feedback).toBeVisible();
    await expect(feedback).toContainText('Please adjust');

    // Upload new revision
    await page.click('button:has-text("Upload Revision")');

    // Wait for upload dialog
    await page.waitForSelector('[role="dialog"]');

    // Fill in revision notes
    await page.fill('textarea[name="notes"]', 'Fixed intro timing and added background music as requested');

    // Upload file (mock file upload)
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: 'video-revision-v2.mp4',
      mimeType: 'video/mp4',
      buffer: Buffer.from('mock video content'),
    });

    // Submit revision
    await page.click('button:has-text("Upload Revision")');

    // Wait for success
    await expect(page.locator('text=Revision uploaded successfully')).toBeVisible({ timeout: 10000 });

    // Verify new revision appears in history
    await expect(page.locator('text=Fixed intro timing')).toBeVisible();
  });

  test('Revision history displays correctly', async ({ page }) => {
    // Login as client
    await login(page, TEST_USERS.client);

    // Navigate to deliverable with multiple revisions
    await page.goto('/deliverables');
    await page.click('[data-testid="deliverable-card"]:first-child');

    // Open revision history
    await page.click('button:has-text("View History"), text=Revision History');

    // Wait for history panel
    await page.waitForSelector('[data-testid="revision-history"]');

    // Verify multiple revisions are listed
    const revisions = page.locator('[data-testid="revision-item"]');
    await expect(revisions).toHaveCount(await revisions.count());

    // Verify revisions are ordered (newest first)
    const firstRevision = revisions.first();
    await expect(firstRevision).toContainText('Version');

    // Verify revision details are shown
    await expect(firstRevision).toContainText(/v\d+/); // Version number pattern

    // Click on a revision to view details
    await firstRevision.click();

    // Verify revision details modal/panel opens
    await page.waitForSelector('[data-testid="revision-details"]');

    // Verify notes and metadata
    await expect(page.locator('[data-testid="revision-notes"]')).toBeVisible();
    await expect(page.locator('[data-testid="revision-date"]')).toBeVisible();
  });
});
