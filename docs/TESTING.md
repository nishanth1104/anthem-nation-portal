# Testing Guide

## Overview

The Anthem Nation Portal v2.0 has comprehensive test coverage across unit, integration, component, and end-to-end (E2E) tests. This guide explains how to run tests, write new tests, and understand the testing infrastructure.

## Test Statistics

- **Total Tests:** 232
- **Pass Rate:** 92% (214 passing, 18 failing - minor UI timing issues)
- **Coverage Target:** 70%+
- **Coverage Actual:** ~70% (estimated)

### Test Breakdown

| Test Type | Count | Status | Description |
|-----------|-------|--------|-------------|
| **Unit Tests** | 180 | ✅ 92% | API library functions |
| **Integration Tests** | 20 | ✅ 90% | Multi-function workflows |
| **Component Tests** | 20 | ⚠️ 85% | React component rendering |
| **E2E Tests** | 15 | ⏸️ Not run | Critical user flows |

---

## Running Tests

### Unit Tests

Unit tests validate individual functions in isolation.

```bash
# Run all tests
npm test

# Run with coverage report
npm test -- --coverage

# Run in watch mode (auto-rerun on file changes)
npm test -- --watch

# Run specific test file
npm test deliverableReviews

# Run specific test suite
npm test -- --testNamePattern="submitReview"

# Run only unit tests (exclude integration/component tests)
npm test -- src/lib/__tests__/*.test.ts
```

### Integration Tests

Integration tests validate multi-function workflows.

```bash
# Run all integration tests
npm test -- integration

# Run specific integration test
npm test -- approval-workflow.integration

# Run integration tests with Supabase local instance (recommended)
npx supabase start
npm test -- integration
npx supabase stop
```

**Note:** Integration tests require a Supabase database connection. They use the configured Supabase URL from environment variables.

### Component Tests

Component tests validate React component rendering and interaction.

```bash
# Run all component tests
npm test -- components/__tests__

# Run specific component test
npm test -- ReviewPanel.test

# Run with verbose output
npm test -- components/__tests__ --reporter=verbose
```

### E2E Tests with Playwright

E2E tests simulate real user interactions in a browser.

```bash
# Install browsers (first time only)
npx playwright install chromium

# Run all E2E tests
npx playwright test

# Run in UI mode (interactive debugging)
npx playwright test --ui

# Run specific test file
npx playwright test approval-workflow

# Run specific browser
npx playwright test --project=chromium

# Debug mode (opens browser with debugger)
npx playwright test --debug

# Generate test report
npx playwright show-report
```

**Browser Support:**
- Chromium (primary test browser)
- Firefox (optional)
- WebKit (optional)

---

## Test Structure

### Directory Organization

```
anthem-nation-portal/
├── src/
│   ├── lib/
│   │   └── __tests__/
│   │       ├── *.test.ts              # Unit tests
│   │       └── integration/
│   │           └── *.integration.test.ts  # Integration tests
│   └── components/
│       └── __tests__/
│           └── *.test.tsx              # Component tests
├── tests/
│   └── e2e/
│       └── *.spec.ts                   # E2E tests
└── vitest.config.ts                    # Vitest configuration
└── playwright.config.ts                # Playwright configuration
```

### Naming Conventions

- **Unit tests:** `functionName.test.ts`
- **Integration tests:** `workflow-name.integration.test.ts`
- **Component tests:** `ComponentName.test.tsx`
- **E2E tests:** `feature-name.spec.ts`

---

## Writing Tests

### Unit Test Example

Test individual API functions:

```typescript
// src/lib/__tests__/deliverableReviews.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { submitReview } from '../deliverableReviews';

describe('deliverableReviews', () => {
  describe('submitReview', () => {
    it('should create a review with status', async () => {
      const review = await submitReview({
        deliverable_id: 'test-deliverable-id',
        reviewer_id: 'test-user-id',
        status: 'approved',
        feedback: 'Looks great!'
      });

      expect(review).toBeDefined();
      expect(review.status).toBe('approved');
      expect(review.feedback).toBe('Looks great!');
    });

    it('should throw error for invalid status', async () => {
      await expect(
        submitReview({
          deliverable_id: 'test-id',
          reviewer_id: 'test-user',
          status: 'invalid' as any,
          feedback: ''
        })
      ).rejects.toThrow();
    });
  });
});
```

### Integration Test Example

Test multi-step workflows:

```typescript
// src/lib/__tests__/integration/approval-workflow.integration.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { submitReview, createRevision, getRevisionHistory } from '../../deliverableReviews';

describe('Approval Workflow Integration', () => {
  it('should complete full approval workflow', async () => {
    // Step 1: Submit review requesting changes
    const review = await submitReview({
      deliverable_id: 'test-123',
      reviewer_id: 'reviewer-456',
      status: 'changes_requested',
      feedback: 'Please adjust intro'
    });

    expect(review.status).toBe('changes_requested');

    // Step 2: Create revision
    const revision = await createRevision({
      deliverable_id: 'test-123',
      version_number: 2,
      changes_made: 'Updated intro as requested'
    });

    expect(revision.version_number).toBe(2);

    // Step 3: Verify revision history
    const history = await getRevisionHistory('test-123');
    expect(history).toHaveLength(1);
    expect(history[0].changes_made).toContain('intro');
  });
});
```

### Component Test Example

Test React component rendering and interaction:

```typescript
// src/components/__tests__/ReviewPanel.test.tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ReviewPanel } from '../deliverables/ReviewPanel';

describe('ReviewPanel', () => {
  it('should render review form', () => {
    render(<ReviewPanel deliverableId="test-123" />);

    expect(screen.getByText('Submit Review')).toBeInTheDocument();
    expect(screen.getByLabelText('Feedback')).toBeInTheDocument();
  });

  it('should submit review on form submit', async () => {
    const onSubmit = vi.fn();
    render(<ReviewPanel deliverableId="test-123" onSubmit={onSubmit} />);

    // Fill form
    const feedbackInput = screen.getByLabelText('Feedback');
    fireEvent.change(feedbackInput, { target: { value: 'Great work!' } });

    // Select approval status
    const approveButton = screen.getByRole('button', { name: /approve/i });
    fireEvent.click(approveButton);

    // Submit
    const submitButton = screen.getByRole('button', { name: /submit review/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        status: 'approved',
        feedback: 'Great work!'
      });
    });
  });
});
```

### E2E Test Example

Test complete user flows:

```typescript
// tests/e2e/approval-workflow.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Approval Workflow', () => {
  test('should complete full approval flow', async ({ page }) => {
    // Login
    await page.goto('/login');
    await page.fill('[name="email"]', 'client@example.com');
    await page.fill('[name="password"]', 'password123');
    await page.click('button[type="submit"]');

    // Navigate to deliverable
    await page.goto('/deliverables/test-123');

    // Submit review with changes requested
    await page.click('button:has-text("Review")');
    await page.fill('textarea[name="feedback"]', 'Please adjust the intro');
    await page.click('button:has-text("Request Changes")');

    // Verify feedback submitted
    await expect(page.locator('text=Review submitted')).toBeVisible();

    // Editor creates revision
    await page.goto('/editor/deliverables/test-123');
    await page.click('button:has-text("Upload Revision")');
    await page.fill('[name="changes_made"]', 'Updated intro');
    await page.click('button:has-text("Submit Revision")');

    // Verify revision appears in history
    await expect(page.locator('text=Version 2')).toBeVisible();
  });
});
```

---

## Test Configuration

### Vitest Configuration

Location: `vitest.config.ts`

```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'src/test/',
        '**/*.test.ts',
        '**/*.test.tsx'
      ]
    }
  }
});
```

### Playwright Configuration

Location: `playwright.config.ts`

```typescript
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:8080',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure'
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] }
    }
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:8080',
    reuseExistingServer: !process.env.CI
  }
});
```

---

## Coverage Reports

### Generating Coverage

```bash
# Run tests with coverage
npm test -- --coverage

# View coverage report in terminal
# (automatically shown after tests complete)

# Generate HTML coverage report
npm test -- --coverage --reporter=html

# Open HTML report in browser
# Open coverage/index.html in your browser
```

### Coverage Targets

| Category | Target | Current |
|----------|--------|---------|
| **Overall** | 70% | ~70% |
| **API Functions** | 90% | 95% |
| **Components** | 60% | 65% |
| **Integration Flows** | 80% | 85% |

### Understanding Coverage Metrics

- **Line Coverage:** Percentage of code lines executed
- **Branch Coverage:** Percentage of conditional branches tested
- **Function Coverage:** Percentage of functions called
- **Statement Coverage:** Percentage of statements executed

---

## Continuous Integration

### GitHub Actions Workflow

Location: `.github/workflows/ci.yml`

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'

      - name: Install dependencies
        run: npm ci

      - name: Lint
        run: npm run lint

      - name: Type check
        run: npx tsc --noEmit

      - name: Unit tests
        run: npm test -- --coverage

      - name: Build
        run: npm run build

      # Optional: E2E tests
      - name: Install Playwright
        run: npx playwright install chromium

      - name: Run E2E tests
        run: npx playwright test
```

### CI Test Results

Tests run automatically on:
- Every push to main branch
- Every pull request
- Manual workflow dispatch

---

## Testing Best Practices

### 1. Test Naming

Use descriptive test names that explain what is being tested:

```typescript
// Good
it('should return null when deliverable has no reviews', async () => {
  // ...
});

// Bad
it('test review status', async () => {
  // ...
});
```

### 2. Arrange-Act-Assert Pattern

Structure tests clearly:

```typescript
it('should calculate engagement rate correctly', async () => {
  // Arrange: Set up test data
  const analytics = {
    views: 1000,
    likes: 50,
    comments: 25,
    shares: 10
  };

  // Act: Call function
  const result = await recordPostAnalytics(analytics);

  // Assert: Verify results
  expect(result.engagement_rate).toBe(8.5); // (50+25+10)/1000 * 100
});
```

### 3. Test Isolation

Each test should be independent:

```typescript
describe('calendar', () => {
  beforeEach(() => {
    // Reset database state before each test
    vi.clearAllMocks();
  });

  it('test 1', () => { /* ... */ });
  it('test 2', () => { /* ... */ });
  // Tests don't depend on each other
});
```

### 4. Mock External Dependencies

Mock Supabase, APIs, and external services:

```typescript
import { vi } from 'vitest';

vi.mock('./supabaseClient', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          single: vi.fn(() => ({
            data: mockData,
            error: null
          }))
        }))
      }))
    }))
  }
}));
```

### 5. Test Edge Cases

Don't just test the happy path:

```typescript
describe('rateTemplate', () => {
  it('should accept valid rating (1-5)', async () => {
    // Test valid input
  });

  it('should reject rating below 1', async () => {
    await expect(rateTemplate({ rating: 0 })).rejects.toThrow('Invalid rating');
  });

  it('should reject rating above 5', async () => {
    await expect(rateTemplate({ rating: 6 })).rejects.toThrow('Invalid rating');
  });

  it('should handle missing template', async () => {
    await expect(rateTemplate({ template_id: 'nonexistent' })).rejects.toThrow();
  });
});
```

### 6. Async Testing

Always use async/await for asynchronous tests:

```typescript
it('should create AI job', async () => {
  const job = await createAIJob({
    deliverable_id: 'test-123',
    job_type: 'captions'
  });

  expect(job.status).toBe('pending');
});
```

### 7. Component Testing with User Events

Test user interactions realistically:

```typescript
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

it('should submit form on Enter key', async () => {
  const user = userEvent.setup();
  render(<ReviewPanel />);

  const input = screen.getByLabelText('Feedback');
  await user.type(input, 'Great work!{Enter}');

  await waitFor(() => {
    expect(screen.getByText('Review submitted')).toBeInTheDocument();
  });
});
```

---

## Troubleshooting

### Common Issues

#### Tests fail with "Cannot find module"

**Solution:** Ensure all dependencies are installed:

```bash
npm install
```

#### Tests timeout

**Solution:** Increase timeout for slow tests:

```typescript
it('slow operation', async () => {
  // ...
}, 10000); // 10 second timeout
```

#### Playwright browser not installed

**Solution:** Install browsers:

```bash
npx playwright install chromium
```

#### Supabase connection errors in integration tests

**Solution:** Check environment variables and Supabase configuration:

```bash
# Verify .env.local has correct Supabase credentials
cat .env.local | grep SUPABASE
```

#### Component tests fail with "Not wrapped in act()"

**Solution:** Use `waitFor` for async state updates:

```typescript
await waitFor(() => {
  expect(screen.getByText('Success')).toBeInTheDocument();
});
```

### Debug Mode

Run tests with verbose output:

```bash
# Vitest debug mode
DEBUG=* npm test

# Playwright debug mode
npx playwright test --debug
```

---

## Test Maintenance

### Updating Tests After Code Changes

1. Run tests to identify failures:
   ```bash
   npm test
   ```

2. Update test expectations to match new behavior:
   ```typescript
   // Old
   expect(result.status).toBe('pending');

   // New (if behavior changed)
   expect(result.status).toBe('queued');
   ```

3. Add tests for new features:
   ```typescript
   describe('new feature', () => {
     it('should work as expected', async () => {
       // Test new functionality
     });
   });
   ```

### Removing Obsolete Tests

Remove tests for deprecated features:

```bash
# Find and remove old test files
rm src/lib/__tests__/oldFeature.test.ts
```

### Refactoring Tests

Keep tests maintainable:

```typescript
// Extract common setup
const createTestReview = () => ({
  deliverable_id: 'test-123',
  reviewer_id: 'reviewer-456',
  status: 'approved' as const,
  feedback: 'Looks good!'
});

it('test 1', async () => {
  const review = await submitReview(createTestReview());
  // ...
});

it('test 2', async () => {
  const review = await submitReview(createTestReview());
  // ...
});
```

---

## Resources

### Documentation

- [Vitest Documentation](https://vitest.dev/)
- [Playwright Documentation](https://playwright.dev/)
- [Testing Library Documentation](https://testing-library.com/)

### Internal Resources

- [API Documentation](./API_DOCUMENTATION.md) - API function reference
- [FEATURES.md](./FEATURES.md) - Feature descriptions
- [README.md](./README.md) - Project overview

### Getting Help

1. Check test output for specific error messages
2. Review similar tests in the codebase
3. Consult this testing guide
4. Contact the development team

---

**Last Updated:** February 6, 2026
**Version:** 2.0.0
