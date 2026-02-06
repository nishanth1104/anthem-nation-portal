import { test, expect } from '@playwright/test';
import { login, TEST_USERS } from './helpers/auth';

test.describe('Collaboration E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
  });

  test('Add comment at video timestamp, reply, and resolve', async ({ page }) => {
    // Login as client
    await login(page, TEST_USERS.client);

    // Navigate to deliverable with video
    await page.goto('/deliverables');
    await page.click('[data-testid="deliverable-card"]:first-child');

    // Wait for video player
    await page.waitForSelector('[data-testid="video-player"]', { timeout: 5000 });

    // Seek to specific timestamp (e.g., 30 seconds)
    const videoPlayer = page.locator('video').first();
    await videoPlayer.evaluate((video: HTMLVideoElement) => {
      video.currentTime = 30;
    });

    // Wait for video to seek
    await page.waitForTimeout(500);

    // Click "Add Comment" button
    await page.click('button:has-text("Add Comment"), [data-action="add-comment"]');

    // Wait for comment form
    await page.waitForSelector('[data-testid="comment-form"]');

    // Verify timestamp is captured
    await expect(page.locator('text=0:30, text=30s')).toBeVisible();

    // Enter comment
    await page.fill('textarea[name="comment"]', 'The transition here feels too abrupt. Can we smooth it out?');

    // Submit comment
    await page.click('button:has-text("Post Comment")');

    // Wait for comment to appear
    await expect(page.locator('[data-testid="comment"]:has-text("The transition here")')).toBeVisible({
      timeout: 5000,
    });

    // Verify timestamp is shown
    const comment = page.locator('[data-testid="comment"]').first();
    await expect(comment.locator('[data-testid="comment-timestamp"]')).toContainText('0:30');

    // Reply to comment (switch to editor account)
    await page.context().clearCookies();
    await login(page, TEST_USERS.editor);

    // Navigate to same deliverable
    await page.goto('/admin/deliverables');
    await page.click('[data-testid="deliverable-card"]:first-child');

    // Wait for comments to load
    await page.waitForSelector('[data-testid="comment"]');

    // Click reply on the comment
    const commentWithText = page.locator('[data-testid="comment"]:has-text("The transition here")');
    await commentWithText.locator('button:has-text("Reply")').click();

    // Wait for reply form
    await page.waitForSelector('[data-testid="reply-form"]');

    // Enter reply
    await page.fill('textarea[name="reply"]', 'Good catch! I\'ll add a crossfade transition. Give me an hour.');

    // Submit reply
    await page.click('button:has-text("Post Reply")');

    // Wait for reply to appear
    await expect(page.locator('[data-testid="comment-reply"]:has-text("Good catch")')).toBeVisible({
      timeout: 5000,
    });

    // Resolve comment (editor can resolve)
    await commentWithText.locator('button:has-text("Resolve")').click();

    // Verify comment is marked as resolved
    await expect(commentWithText.locator('[data-testid="resolved-badge"]')).toBeVisible();

    // Verify resolved comments can be filtered
    await page.click('button:has-text("Show Resolved"), [data-filter="resolved"]');

    await expect(commentWithText).toBeVisible();
  });

  test('Multiple users viewing - verify active viewers list', async ({ page, context }) => {
    // Create second browser context for second user
    const page2 = await context.newPage();

    // User 1 (client) views deliverable
    await login(page, TEST_USERS.client);
    await page.goto('/deliverables');
    await page.click('[data-testid="deliverable-card"]:first-child');

    // Wait for deliverable to load
    await page.waitForSelector('[data-testid="video-player"]');

    // User 2 (editor) views same deliverable
    await login(page2, TEST_USERS.editor);
    await page2.goto('/admin/deliverables');
    await page2.click('[data-testid="deliverable-card"]:first-child');

    // Wait for both pages to load
    await page2.waitForSelector('[data-testid="video-player"]');

    // Wait for active viewers to update (real-time feature)
    await page.waitForTimeout(2000);

    // Verify active viewers list shows both users
    const activeViewers = page.locator('[data-testid="active-viewers"]');
    await expect(activeViewers).toBeVisible({ timeout: 5000 });

    // Should show at least 2 viewers
    const viewerAvatars = page.locator('[data-testid="viewer-avatar"]');
    await expect(viewerAvatars).toHaveCount(2, { timeout: 5000 });

    // Hover over avatar to see name
    await viewerAvatars.first().hover();
    await page.waitForSelector('[role="tooltip"]', { timeout: 2000 });

    // Verify names are shown
    // Note: actual names depend on your user data
    await expect(page.locator('[role="tooltip"]')).toBeVisible();

    // User 2 leaves
    await page2.close();

    // Wait for viewer list to update
    await page.waitForTimeout(3000);

    // Verify viewer count decreased
    await expect(viewerAvatars).toHaveCount(1, { timeout: 5000 });
  });
});
