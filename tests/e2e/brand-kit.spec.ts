import { test, expect } from '@playwright/test';
import { login, TEST_USERS } from './helpers/auth';

test.describe('Brand Kit E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
  });

  test('Create brand kit, upload assets, and set as active', async ({ page }) => {
    // Login as client
    await login(page, TEST_USERS.client);

    // Navigate to brand kits
    await page.goto('/brand-kits');
    await page.waitForLoadState('networkidle');

    // Click "Create Brand Kit" button
    await page.click('button:has-text("Create Brand Kit"), button:has-text("New Brand Kit")');

    // Wait for form
    await page.waitForSelector('[data-testid="brand-kit-form"]');

    // Fill in brand kit details
    await page.fill('input[name="name"]', 'Acme Corporation Brand Kit');

    // Upload logo
    const logoInput = page.locator('input[name="logo"][type="file"]');
    await logoInput.setInputFiles({
      name: 'logo.png',
      mimeType: 'image/png',
      buffer: Buffer.from('mock logo image'),
    });

    // Set colors
    await page.fill('input[name="primary_color"]', '#FF5733');
    await page.fill('input[name="secondary_color"]', '#33C3FF');
    await page.fill('input[name="accent_color"]', '#FFD700');

    // Set font
    await page.fill('input[name="font_family"]', 'Montserrat');

    // Save brand kit
    await page.click('button:has-text("Save Brand Kit")');

    // Wait for success
    await expect(page.locator('text=Brand kit created successfully')).toBeVisible({ timeout: 5000 });

    // Verify brand kit appears in list
    await expect(page.locator('text=Acme Corporation Brand Kit')).toBeVisible();

    // Click on the brand kit to view details
    await page.click('text=Acme Corporation Brand Kit');

    // Navigate to assets tab
    await page.click('button:has-text("Assets"), [role="tab"]:has-text("Assets")');

    // Upload additional assets
    await page.click('button:has-text("Upload Asset")');

    // Select asset type
    await page.selectOption('select[name="asset_type"]', 'watermark');

    // Upload file
    const assetInput = page.locator('input[type="file"]').last();
    await assetInput.setInputFiles({
      name: 'watermark.png',
      mimeType: 'image/png',
      buffer: Buffer.from('mock watermark'),
    });

    // Save asset
    await page.click('button:has-text("Upload")');

    // Wait for asset to appear
    await expect(page.locator('text=Watermark asset uploaded')).toBeVisible({ timeout: 5000 });

    // Set brand kit as active
    await page.click('button:has-text("Set as Active"), [data-action="activate-brand-kit"]');

    // Confirm if needed
    const confirmButton = page.locator('button:has-text("Confirm")');
    if (await confirmButton.isVisible({ timeout: 2000 })) {
      await confirmButton.click();
    }

    // Verify active badge
    await expect(page.locator('[data-testid="active-badge"]')).toBeVisible();
  });

  test('Apply brand kit to project', async ({ page }) => {
    // Login as client
    await login(page, TEST_USERS.client);

    // Navigate to projects
    await page.goto('/projects');
    await page.waitForLoadState('networkidle');

    // Click on a project
    await page.click('[data-testid="project-card"]:first-child');

    // Open project settings
    await page.click('button:has-text("Settings"), [data-testid="project-settings"]');

    // Navigate to branding tab
    await page.click('button:has-text("Branding"), [role="tab"]:has-text("Branding")');

    // Select brand kit
    await page.click('button:has-text("Apply Brand Kit")');

    // Wait for brand kit selector
    await page.waitForSelector('[data-testid="brand-kit-selector"]');

    // Select the Acme brand kit
    await page.click('text=Acme Corporation Brand Kit');

    // Apply
    await page.click('button:has-text("Apply")');

    // Wait for success
    await expect(page.locator('text=Brand kit applied')).toBeVisible({ timeout: 5000 });

    // Verify colors are applied
    // Check if primary color is visible in UI
    const colorPreview = page.locator('[data-testid="primary-color-preview"]');
    await expect(colorPreview).toHaveCSS('background-color', 'rgb(255, 87, 51)'); // #FF5733

    // Verify logo is displayed
    await expect(page.locator('img[alt*="logo"]')).toBeVisible();
  });
});
