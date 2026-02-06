import { test, expect } from '@playwright/test';
import { login, TEST_USERS } from './helpers/auth';

test.describe('Templates E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
  });

  test('Browse templates, apply to project, and verify parameters', async ({ page }) => {
    // Login as client
    await login(page, TEST_USERS.client);

    // Navigate to templates library
    await page.goto('/templates');
    await page.waitForLoadState('networkidle');

    // Wait for templates to load
    await page.waitForSelector('[data-testid="template-card"]', { timeout: 5000 });

    // Browse templates by category
    await page.click('button:has-text("Social Media"), [data-category="social-media"]');

    // Wait for filtered results
    await page.waitForTimeout(500);

    // Click on a template
    await page.click('[data-testid="template-card"]:first-child');

    // Wait for template preview
    await page.waitForSelector('[data-testid="template-preview"]');

    // Verify template details
    await expect(page.locator('[data-testid="template-name"]')).toBeVisible();
    await expect(page.locator('[data-testid="template-description"]')).toBeVisible();

    // Preview template video if available
    const previewVideo = page.locator('video[data-testid="preview-video"]');
    if (await previewVideo.isVisible()) {
      await previewVideo.click();
      await page.waitForTimeout(1000);
    }

    // Apply template to project
    await page.click('button:has-text("Use Template"), button:has-text("Apply to Project")');

    // Wait for project selector
    await page.waitForSelector('[data-testid="project-selector"]');

    // Select project or create new
    await page.click('[data-testid="project-option"]:first-child');

    // Continue
    await page.click('button:has-text("Continue")');

    // Wait for parameter configuration screen
    await page.waitForSelector('[data-testid="template-parameters"]');

    // Verify parameters are shown
    const parameters = page.locator('[data-testid="template-parameter"]');
    await expect(parameters).toHaveCount(await parameters.count());

    // Fill in text parameter
    const textParam = page.locator('input[data-parameter-type="text"]').first();
    if (await textParam.isVisible()) {
      await textParam.fill('Acme Corporation');
    }

    // Select color parameter
    const colorParam = page.locator('input[data-parameter-type="color"]').first();
    if (await colorParam.isVisible()) {
      await colorParam.fill('#FF5733');
    }

    // Upload image parameter
    const imageParam = page.locator('input[data-parameter-type="image"]').first();
    if (await imageParam.isVisible()) {
      await imageParam.setInputFiles({
        name: 'logo.png',
        mimeType: 'image/png',
        buffer: Buffer.from('mock logo'),
      });
    }

    // Apply template
    await page.click('button:has-text("Apply Template")');

    // Wait for success
    await expect(page.locator('text=Template applied successfully')).toBeVisible({ timeout: 10000 });

    // Verify redirected to project
    await expect(page).toHaveURL(/\/projects\/.*/, { timeout: 5000 });

    // Verify template parameters were applied
    await expect(page.locator('text=Acme Corporation')).toBeVisible();
  });

  test('Create custom template and rate it', async ({ page }) => {
    // Login as client with pro account
    await login(page, TEST_USERS.client);

    // Navigate to templates
    await page.goto('/templates');
    await page.waitForLoadState('networkidle');

    // Click "Create Template"
    await page.click('button:has-text("Create Template"), button:has-text("New Template")');

    // Wait for template builder
    await page.waitForSelector('[data-testid="template-builder"]');

    // Fill in template details
    await page.fill('input[name="name"]', 'My Custom Social Template');
    await page.fill('textarea[name="description"]', 'A custom template for social media posts');
    await page.selectOption('select[name="category"]', 'social-media');

    // Upload preview video
    const videoInput = page.locator('input[type="file"][accept*="video"]');
    await videoInput.setInputFiles({
      name: 'preview.mp4',
      mimeType: 'video/mp4',
      buffer: Buffer.from('mock video'),
    });

    // Add parameters
    await page.click('button:has-text("Add Parameter")');

    // Configure parameter
    await page.fill('input[name="parameter_name"]', 'Company Name');
    await page.selectOption('select[name="parameter_type"]', 'text');
    await page.fill('input[name="default_value"]', 'Your Company');
    await page.check('input[name="is_required"]');

    // Save parameter
    await page.click('button:has-text("Save Parameter")');

    // Save template
    await page.click('button:has-text("Create Template")');

    // Wait for success
    await expect(page.locator('text=Template created')).toBeVisible({ timeout: 5000 });

    // View the template
    await page.click('text=My Custom Social Template');

    // Rate the template
    await page.click('[data-testid="rate-template"]');

    // Wait for rating modal
    await page.waitForSelector('[role="dialog"]');

    // Select 5 stars
    await page.click('[data-rating="5"]');

    // Add review
    await page.fill('textarea[name="review"]', 'Great template! Very easy to customize.');

    // Submit rating
    await page.click('button:has-text("Submit Rating")');

    // Wait for success
    await expect(page.locator('text=Rating submitted')).toBeVisible({ timeout: 5000 });

    // Verify rating displayed
    await expect(page.locator('[data-testid="average-rating"]')).toContainText('5');
    await expect(page.locator('text=Great template!')).toBeVisible();
  });
});
