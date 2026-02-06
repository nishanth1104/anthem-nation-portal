import { test, expect } from '@playwright/test';
import { login, TEST_USERS } from './helpers/auth';

test.describe('Workflows E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
  });

  test('Create workflow, trigger manually, and verify execution log', async ({ page }) => {
    // Login as admin
    await login(page, TEST_USERS.admin);

    // Navigate to workflows
    await page.goto('/admin/workflows');
    await page.waitForLoadState('networkidle');

    // Click "Create Workflow"
    await page.click('button:has-text("Create Workflow"), button:has-text("New Workflow")');

    // Wait for workflow builder
    await page.waitForSelector('[data-testid="workflow-builder"]', { timeout: 5000 });

    // Fill in workflow details
    await page.fill('input[name="name"]', 'Auto-Publish Approved Videos');
    await page.fill('textarea[name="description"]', 'Automatically schedule social posts when videos are approved');

    // Select trigger
    await page.selectOption('select[name="trigger_type"]', 'deliverable_approved');

    // Add first action - Schedule Post
    await page.click('button:has-text("Add Action")');

    await page.waitForSelector('[data-testid="action-form"]');

    await page.selectOption('select[name="action_type"]', 'schedule_post');

    // Configure action
    await page.click('button:has-text("Configure")');

    await page.waitForSelector('[data-testid="action-config"]');

    await page.selectOption('select[name="platform"]', 'tiktok');
    await page.fill('input[name="delay_hours"]', '2');

    await page.click('button:has-text("Save Action")');

    // Add second action - Send Notification
    await page.click('button:has-text("Add Action")');

    await page.selectOption('select[name="action_type"]', 'send_notification');

    await page.click('button:has-text("Configure")');

    await page.fill('input[name="recipient_email"]', 'client@example.com');
    await page.fill('textarea[name="message"]', 'Your video has been approved and scheduled for posting!');

    await page.click('button:has-text("Save Action")');

    // Verify actions are listed
    await expect(page.locator('[data-testid="action-item"]')).toHaveCount(2);

    // Save workflow
    await page.click('button:has-text("Create Workflow")');

    // Wait for success
    await expect(page.locator('text=Workflow created successfully')).toBeVisible({ timeout: 5000 });

    // Verify workflow in list
    await expect(page.locator('text=Auto-Publish Approved Videos')).toBeVisible();

    // Trigger workflow manually
    await page.click('text=Auto-Publish Approved Videos');

    // Wait for workflow details
    await page.waitForSelector('[data-testid="workflow-details"]');

    // Click "Run Workflow" for manual trigger
    await page.click('button:has-text("Run Workflow"), button:has-text("Trigger Manually")');

    // Confirm execution
    await page.waitForSelector('[role="dialog"]');
    await page.click('button:has-text("Confirm"), button:has-text("Run Now")');

    // Wait for execution to start
    await expect(page.locator('text=Workflow execution started')).toBeVisible({ timeout: 5000 });

    // Navigate to execution history
    await page.click('button:has-text("Execution History"), [data-tab="executions"]');

    // Wait for executions list
    await page.waitForSelector('[data-testid="execution-list"]');

    // Verify execution is listed
    const latestExecution = page.locator('[data-testid="execution-item"]').first();
    await expect(latestExecution).toBeVisible();

    // Click on execution to view details
    await latestExecution.click();

    // Wait for execution details
    await page.waitForSelector('[data-testid="execution-details"]');

    // Verify execution log
    await expect(page.locator('[data-testid="execution-log"]')).toBeVisible();

    // Verify actions are logged
    await expect(page.locator('text=schedule_post')).toBeVisible();
    await expect(page.locator('text=send_notification')).toBeVisible();

    // Verify status
    const statusBadge = page.locator('[data-testid="execution-status"]');
    await expect(statusBadge).toHaveText(/Running|Completed|Pending/);

    // Wait for execution to complete (if running)
    await page.waitForTimeout(3000);

    // Refresh to see final status
    await page.reload();
    await page.waitForLoadState('networkidle');

    // Verify completion
    await expect(statusBadge).toHaveText(/Completed/);

    // Verify execution log shows all steps
    const logEntries = page.locator('[data-testid="log-entry"]');
    await expect(logEntries).toHaveCount(2, { timeout: 5000 });

    // Verify each action shows success
    await expect(page.locator('[data-testid="log-entry"]:has-text("schedule_post")')).toContainText(/completed|success/i);
    await expect(page.locator('[data-testid="log-entry"]:has-text("send_notification")')).toContainText(/completed|success/i);
  });
});
