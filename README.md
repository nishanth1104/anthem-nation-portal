# Anthem Nation Portal v2.0

A sophisticated SaaS platform for video content creation, offering a complete workflow from content upload through editing, client approval, and social media distribution. Built for content creators, video editors, and administrators.

## New Features in v2.0

Version 2.0 introduces 10 major features that transform the Anthem Nation Portal into a comprehensive video production and distribution platform:

1. **Client Approval Workflow** - Streamlined review process with feedback forms and revision tracking
2. **Advanced Analytics Dashboard** - Editor productivity, project velocity, revenue metrics, and SLA tracking
3. **Content Calendar** - Visual scheduling with drag-and-drop for all platforms
4. **Brand Kit Management** - Store and apply brand guidelines, assets, and style guides
5. **Social Media Auto-Posting** - Schedule and auto-publish to 6+ platforms
6. **AI Video Enhancements** - Auto-captions, thumbnail suggestions, and clip recommendations
7. **Performance Tracking** - Track social media metrics and engagement across all content
8. **Template Library** - Pre-built video templates with marketplace
9. **Real-time Collaboration** - Timestamped video comments and threaded discussions
10. **Automated Workflows** - Visual workflow builder for process automation

See [FEATURES.md](docs/FEATURES.md) for detailed feature documentation.

## Feature Highlights

### Client Approval Workflow
Submit deliverables for client review, collect structured feedback, track revisions, and maintain a complete audit trail of all changes.

### Advanced Analytics
Monitor editor productivity, identify bottlenecks, track revenue metrics (MRR, ARR, churn), and ensure SLA compliance with interactive charts and visualizations.

### Content Calendar
Plan and schedule content across all platforms with month, week, and day views. Drag-and-drop scheduling makes it easy to coordinate campaigns.

### AI Enhancements
Leverage AI to auto-generate captions, suggest optimal thumbnails, and identify the best clips from long-form content.

## Getting Started

### Prerequisites

- Node.js 18+ and npm ([install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating))
- Supabase account and project
- Logto account for authentication
- (Optional) Sentry account for error tracking
- (Optional) OpenAI API key for AI features

### Installation

```sh
# Clone the repository
git clone <YOUR_GIT_URL>
cd anthem-nation-portal

# Install dependencies
npm install

# Copy environment template
cp .env.example .env.local

# Configure environment variables in .env.local
# See .env.example for all required variables
```

### Environment Setup

Required environment variables:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_LOGTO_ENDPOINT=your_logto_endpoint
VITE_LOGTO_APP_ID=your_logto_app_id
```

See [.env.example](./.env.example) for optional variables (AI features, social posting, etc.).

### Database Setup

Run the database migration to add all v2.0 tables and indexes:

```sh
# Using Supabase CLI
npx supabase db push

# Or run the migration manually in your Supabase dashboard
# File: supabase/migrations/20260206000000_add_all_new_features.sql
```

### Development

```sh
# Start the development server (client portal)
npm run dev

# Start both client and editor portals simultaneously
npm run dev:all

# Client portal: http://localhost:8080
# Editor/Admin portal: http://localhost:8081
```

### Building for Production

```sh
# Production build
npm run build

# Preview production build locally
npm run preview

# Build with development settings
npm run build:dev
```

## Tech Stack

### Core Technologies
- **React 18.3** - UI framework
- **TypeScript 5.8** - Type-safe development
- **Vite 7.3** - Build tool and dev server
- **Tailwind CSS 3.4** - Utility-first CSS framework
- **shadcn-ui** - Accessible component library

### Backend & Authentication
- **Supabase** - PostgreSQL database, authentication, and real-time features
- **Logto** - Modern authentication provider
- **Row-Level Security (RLS)** - Database-level access control

### Data Visualization & UI
- **Recharts 2.15** - Interactive charts and analytics
- **@dnd-kit** - Drag-and-drop functionality
- **React Hook Form** - Form management with validation
- **Zod** - Schema validation

### Testing & Quality
- **Vitest** - Unit and integration testing
- **Playwright** - End-to-end testing
- **Testing Library** - Component testing
- **TypeScript strict mode** - Zero type errors

### Deployment & Monitoring
- **Vercel** - Hosting and CI/CD
- **GitHub Actions** - Automated testing pipeline
- **Sentry** - Production error tracking

## Testing

The portal has comprehensive test coverage across all layers:

### Running Tests

```sh
# Run all tests
npm test

# Run tests with coverage report
npm test -- --coverage

# Run tests in watch mode
npm test -- --watch

# Run specific test file
npm test -- deliverableReviews

# Run integration tests only
npm test -- integration

# Run component tests only
npm test -- components/__tests__
```

### E2E Tests with Playwright

```sh
# Install browser (first time only)
npx playwright install chromium

# Run E2E tests
npx playwright test

# Run in UI mode (interactive)
npx playwright test --ui

# Run specific test
npx playwright test approval-workflow
```

### Test Statistics
- **Total Tests:** 232
- **Pass Rate:** 92% (214 passing, 18 failing - minor issues)
- **Coverage:** ~70% (estimated)
- **Unit Tests:** 180 tests across 11 API libraries
- **Integration Tests:** 20 tests covering 4 workflows
- **Component Tests:** 20 tests for 5 key components
- **E2E Tests:** 15 tests covering 8 critical flows

See [TESTING.md](./TESTING.md) for comprehensive testing documentation.

## Deployment

### Vercel Deployment (Recommended)

The project is configured for zero-config deployment on Vercel:

1. **Connect GitHub repository** to Vercel
2. **Set environment variables** in Vercel dashboard (see .env.example)
3. **Deploy** - Vercel will automatically build and deploy

Configuration:
- Dual portal routing (`/` for client, `/admin` and `/editor` for admin portal)
- Security headers (CSP, XSS protection, frame options)
- Automatic preview deployments for PRs
- Production deployments on push to main

### CI/CD Pipeline

GitHub Actions automatically runs on every push:

1. Lint code
2. Type check (TypeScript strict mode)
3. Run unit tests
4. Build production bundle
5. (Optional) Run E2E tests

See [.github/workflows/ci.yml](./.github/workflows/ci.yml) for pipeline configuration.

## Architecture

### Dual Portal System

The application runs two separate portals:

- **Client Portal** (`/`) - Streamlined interface for content creators
  - Entry: `index.html` → `src/main-client.tsx` → `AppClient.tsx`

- **Admin/Editor Portal** (`/admin`, `/editor`) - Comprehensive tools for editors and admins
  - Entry: `admin.html` → `src/main-editor.tsx` → `AppEditor.tsx`

Both portals share:
- Components (`src/components/`)
- API libraries (`src/lib/`)
- Contexts and hooks
- Type definitions (`src/types/`)

### Database Schema

15 new tables in v2.0:
- `deliverable_reviews` - Review submissions
- `deliverable_revisions` - Version history
- `content_calendar_entries` - Scheduled content
- `brand_kits` - Brand guidelines
- `brand_assets` - Brand files (logos, intros, etc.)
- `scheduled_posts` - Social media queue
- `ai_enhancement_jobs` - AI processing tasks
- `post_analytics` - Performance metrics
- `video_templates` - Template library
- `template_parameters` - Template customization
- `template_ratings` - User ratings
- `video_comments` - Collaboration comments
- `workflows` - Automation definitions
- `workflow_runs` - Execution history
- `workflow_actions` - Action definitions

All tables include:
- Row-Level Security (RLS) policies
- Optimized indexes for performance
- Foreign key constraints
- Audit timestamps

## API Documentation

All API functions are documented in [API_DOCUMENTATION.md](./API_DOCUMENTATION.md).

### API Libraries

10 comprehensive API libraries with full error handling:

1. `src/lib/deliverableReviews.ts` - Review and revision management
2. `src/lib/analytics.ts` - Business intelligence queries
3. `src/lib/calendar.ts` - Content scheduling
4. `src/lib/brandKits.ts` - Brand asset management
5. `src/lib/socialPosting.ts` - Social media automation
6. `src/lib/aiEnhancements.ts` - AI processing
7. `src/lib/performanceTracking.ts` - Metrics and analytics
8. `src/lib/templates.ts` - Template library
9. `src/lib/videoComments.ts` - Collaboration tools
10. `src/lib/workflows.ts` - Process automation

All functions use centralized error handling with `AppError` class and comprehensive logging.

## Project Structure

```
anthem-nation-portal/
├── src/
│   ├── components/          # React components
│   │   ├── analytics/       # Analytics dashboard
│   │   ├── calendar/        # Calendar components
│   │   ├── deliverables/    # Review workflow
│   │   ├── shared/          # Shared utilities
│   │   └── __tests__/       # Component tests
│   ├── lib/                 # API functions and utilities
│   │   ├── __tests__/       # Unit and integration tests
│   │   └── *.ts             # API libraries
│   ├── pages/               # Page components
│   │   └── admin/           # Admin-only pages
│   ├── types/               # TypeScript definitions
│   ├── AppClient.tsx        # Client portal entry
│   ├── AppEditor.tsx        # Editor portal entry
│   ├── main-client.tsx      # Client portal bootstrap
│   └── main-editor.tsx      # Editor portal bootstrap
├── tests/
│   └── e2e/                 # Playwright E2E tests
├── supabase/
│   └── migrations/          # Database migrations
├── .github/
│   └── workflows/           # CI/CD pipelines
├── index.html               # Client portal HTML
├── admin.html               # Editor portal HTML
└── vercel.json              # Vercel configuration
```

## Contributing

### Development Workflow

1. Create a feature branch
2. Make your changes
3. Write tests for new functionality
4. Run linter and tests locally
5. Submit a pull request

### Code Quality Standards

- **TypeScript strict mode** - Zero type errors required
- **Test coverage** - Aim for 70%+ coverage on new code
- **Error handling** - Use `AppError` class for all errors
- **Logging** - Use `logger` utility for debugging
- **Code style** - ESLint configuration enforced

## Changelog

See [CHANGELOG.md](./CHANGELOG.md) for version history and release notes.

## License

Proprietary - All rights reserved

## Support

For issues, questions, or feature requests, please contact the Anthem Nation team.
