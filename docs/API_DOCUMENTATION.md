# API Documentation

## Overview

This document provides comprehensive documentation for all API functions in the Anthem Nation Portal v2.0. All functions use TypeScript for type safety, implement centralized error handling with the `AppError` class, and include structured logging for debugging and monitoring.

## Table of Contents

1. [Deliverable Reviews](#1-deliverable-reviews)
2. [Analytics](#2-analytics)
3. [Calendar](#3-calendar)
4. [Brand Kits](#4-brand-kits)
5. [Social Posting](#5-social-posting)
6. [AI Enhancements](#6-ai-enhancements)
7. [Performance Tracking](#7-performance-tracking)
8. [Templates](#8-templates)
9. [Video Comments](#9-video-comments)
10. [Workflows](#10-workflows)
11. [Error Handling](#error-handling)
12. [Authentication](#authentication)

---

## 1. Deliverable Reviews

**Location:** `src/lib/deliverableReviews.ts`

Manages the client approval workflow including reviews, feedback, and revision tracking.

### submitReview(review)

Submits a review for a deliverable with approval or change request status.

**Parameters:**
- `review: NewDeliverableReview`
  - `deliverable_id` (string): ID of the deliverable being reviewed
  - `reviewer_id` (string): ID of user submitting the review
  - `status` ('approved' | 'changes_requested'): Review decision
  - `feedback` (string, optional): Detailed feedback text

**Returns:** `Promise<DeliverableReview>`

**Errors:**
- `DATABASE_ERROR`: Database operation failed
- `REVIEW_CREATE_FAILED`: Failed to create review record

**Example:**
```typescript
const review = await submitReview({
  deliverable_id: '123e4567-e89b-12d3-a456-426614174000',
  reviewer_id: 'user-123',
  status: 'changes_requested',
  feedback: 'Please adjust the intro and add captions'
});
```

---

### getReviewStatus(deliverableId)

Gets the latest review status for a deliverable.

**Parameters:**
- `deliverableId` (string): ID of the deliverable

**Returns:** `Promise<DeliverableReview | null>`

**Example:**
```typescript
const latestReview = await getReviewStatus('123e4567-e89b-12d3-a456-426614174000');
if (latestReview?.status === 'approved') {
  // Proceed to publishing
}
```

---

### getAllReviews(deliverableId)

Gets complete review history for a deliverable.

**Parameters:**
- `deliverableId` (string): ID of the deliverable

**Returns:** `Promise<DeliverableReview[]>`

**Example:**
```typescript
const reviews = await getAllReviews('123e4567-e89b-12d3-a456-426614174000');
console.log(`Total reviews: ${reviews.length}`);
```

---

### createRevision(revision)

Creates a new revision for a deliverable after feedback.

**Parameters:**
- `revision: NewDeliverableRevision`
  - `deliverable_id` (string): ID of the deliverable
  - `version_number` (number): Version number (use `getNextVersionNumber`)
  - `changes_made` (string): Description of changes
  - `revision_url` (string, optional): URL to revised file

**Returns:** `Promise<DeliverableRevision>`

**Errors:**
- `REVISION_CREATE_FAILED`: Failed to create revision record

**Example:**
```typescript
const nextVersion = await getNextVersionNumber(deliverableId);
const revision = await createRevision({
  deliverable_id: deliverableId,
  version_number: nextVersion,
  changes_made: 'Updated intro sequence and added captions as requested',
  revision_url: 'https://storage.example.com/revision-v2.mp4'
});
```

---

### getRevisionHistory(deliverableId)

Gets all revisions for a deliverable in descending order by version.

**Parameters:**
- `deliverable_id` (string): ID of the deliverable

**Returns:** `Promise<DeliverableRevision[]>`

---

### getNextVersionNumber(deliverableId)

Gets the next version number for a new revision.

**Parameters:**
- `deliverableId` (string): ID of the deliverable

**Returns:** `Promise<number>` - Next version number (1 if no revisions exist)

---

### updateReviewStatus(reviewId, status, feedback?)

Updates an existing review's status.

**Parameters:**
- `reviewId` (string): ID of the review
- `status` ('approved' | 'changes_requested'): New status
- `feedback` (string, optional): Updated feedback

**Returns:** `Promise<DeliverableReview>`

**Errors:**
- `REVIEW_NOT_FOUND`: Review with given ID not found

---

## 2. Analytics

**Location:** `src/lib/analytics.ts`

Provides business intelligence queries for editor productivity, project velocity, revenue, and SLA compliance.

### getEditorStats(dateRange?)

Gets productivity metrics for all editors.

**Parameters:**
- `dateRange` (DateRange, optional): Filter by date range
  - `start` (Date): Start date
  - `end` (Date): End date

**Returns:** `Promise<EditorStats[]>`

**Response Fields:**
- `editor_id` (string): Editor's user ID
- `editor_name` (string): Editor's full name
- `clips_edited` (number): Total clips edited
- `average_editing_time_hours` (number): Average time per project
- `projects_completed` (number): Completed project count
- `quality_score` (number): Quality rating (1-5)

**Example:**
```typescript
const stats = await getEditorStats({
  start: new Date('2026-01-01'),
  end: new Date('2026-01-31')
});

stats.forEach(editor => {
  console.log(`${editor.editor_name}: ${editor.clips_edited} clips, ${editor.quality_score} rating`);
});
```

---

### getProjectVelocity(dateRange?)

Gets project pipeline metrics and identifies bottlenecks.

**Parameters:**
- `dateRange` (DateRange, optional): Filter by date range

**Returns:** `Promise<VelocityMetrics>`

**Response Fields:**
- `total_projects` (number): Total projects in period
- `in_pipeline` (number): Active projects (not completed/cancelled)
- `completed_this_period` (number): Completed projects
- `average_days_to_complete` (number): Average completion time
- `bottlenecks` (Array): Stages with backlogs

**Example:**
```typescript
const velocity = await getProjectVelocity();
console.log(`Average turnaround: ${velocity.average_days_to_complete} days`);
console.log(`Bottlenecks:`, velocity.bottlenecks);
```

---

### getRevenueMetrics(dateRange?)

Gets financial metrics for subscription revenue.

**Parameters:**
- `dateRange` (DateRange, optional): Filter by date range

**Returns:** `Promise<RevenueMetrics>`

**Response Fields:**
- `mrr` (number): Monthly Recurring Revenue
- `arr` (number): Annual Recurring Revenue (MRR × 12)
- `churn_rate` (number): Percentage of cancelled subscriptions
- `arpu` (number): Average Revenue Per User
- `new_customers` (number): New subscriptions in period
- `churned_customers` (number): Cancelled subscriptions

**Example:**
```typescript
const metrics = await getRevenueMetrics({
  start: new Date('2026-01-01'),
  end: new Date('2026-01-31')
});

console.log(`MRR: $${metrics.mrr.toFixed(2)}`);
console.log(`ARR: $${metrics.arr.toFixed(2)}`);
console.log(`Churn Rate: ${metrics.churn_rate.toFixed(2)}%`);
```

---

### getSLACompliance(dateRange?)

Gets Service Level Agreement compliance metrics.

**Parameters:**
- `dateRange` (DateRange, optional): Filter by date range

**Returns:** `Promise<SLAMetrics>`

**Response Fields:**
- `on_time_deliveries` (number): Projects completed within SLA
- `late_deliveries` (number): Projects completed after SLA
- `average_turnaround_hours` (number): Average completion time
- `target_turnaround_hours` (number): SLA target (default: 48)
- `compliance_percentage` (number): Percentage meeting SLA

**Example:**
```typescript
const sla = await getSLACompliance();
console.log(`SLA Compliance: ${sla.compliance_percentage.toFixed(1)}%`);
console.log(`${sla.on_time_deliveries} on-time, ${sla.late_deliveries} late`);
```

---

## 3. Calendar

**Location:** `src/lib/calendar.ts`

Manages content calendar entries for scheduling posts across platforms.

### getCalendarEntries(startDate, endDate, accountId?)

Gets calendar entries within a date range.

**Parameters:**
- `startDate` (Date): Range start date
- `endDate` (Date): Range end date
- `accountId` (string, optional): Filter by account

**Returns:** `Promise<CalendarEntry[]>`

**Example:**
```typescript
const entries = await getCalendarEntries(
  new Date('2026-02-01'),
  new Date('2026-02-28'),
  'account-123'
);
```

---

### createCalendarEntry(entry)

Creates a new calendar entry.

**Parameters:**
- `entry: NewCalendarEntry`
  - `account_id` (string): Account ID
  - `deliverable_id` (string, optional): Associated deliverable
  - `scheduled_date` (string): Date in YYYY-MM-DD format
  - `title` (string): Entry title
  - `description` (string, optional): Entry description
  - `platform` (string, optional): Target platform

**Returns:** `Promise<CalendarEntry>`

**Errors:**
- `CALENDAR_CREATE_FAILED`: Failed to create entry

**Example:**
```typescript
const entry = await createCalendarEntry({
  account_id: 'account-123',
  deliverable_id: 'deliverable-456',
  scheduled_date: '2026-02-15',
  title: 'Product Launch Video',
  platform: 'tiktok'
});
```

---

### updateCalendarEntry(id, updates)

Updates an existing calendar entry.

**Parameters:**
- `id` (string): Entry ID
- `updates` (Partial<CalendarEntry>): Fields to update

**Returns:** `Promise<CalendarEntry>`

**Errors:**
- `CALENDAR_NOT_FOUND`: Entry with given ID not found

---

### deleteCalendarEntry(id)

Deletes a calendar entry.

**Parameters:**
- `id` (string): Entry ID

**Returns:** `Promise<void>`

---

### getMonthEntries(year, month, accountId?)

Helper to get entries for a specific month.

**Parameters:**
- `year` (number): Year (e.g., 2026)
- `month` (number): Month (1-12)
- `accountId` (string, optional): Filter by account

**Returns:** `Promise<CalendarEntry[]>`

**Example:**
```typescript
const februaryPosts = await getMonthEntries(2026, 2, 'account-123');
```

---

### getWeekEntries(startDate, accountId?)

Helper to get entries for a 7-day week.

**Parameters:**
- `startDate` (Date): Week start date
- `accountId` (string, optional): Filter by account

**Returns:** `Promise<CalendarEntry[]>`

---

## 4. Brand Kits

**Location:** `src/lib/brandKits.ts`

Manages brand guidelines, assets, and application to projects.

### getBrandKits(accountId)

Gets all brand kits for an account.

**Parameters:**
- `accountId` (string): Account ID

**Returns:** `Promise<BrandKit[]>`

---

### getActiveBrandKit(accountId)

Gets the currently active brand kit for an account.

**Parameters:**
- `accountId` (string): Account ID

**Returns:** `Promise<BrandKit | null>`

**Example:**
```typescript
const activeBrand = await getActiveBrandKit('account-123');
if (activeBrand) {
  console.log(`Active brand: ${activeBrand.name}`);
  console.log(`Colors: ${activeBrand.brand_colors.join(', ')}`);
}
```

---

### createBrandKit(brandKit)

Creates a new brand kit.

**Parameters:**
- `brandKit: NewBrandKit`
  - `account_id` (string): Account ID
  - `name` (string): Brand kit name
  - `brand_colors` (string[]): Hex color codes
  - `font_primary` (string, optional): Primary font name
  - `font_secondary` (string, optional): Secondary font name
  - `logo_url` (string, optional): Logo image URL
  - `is_active` (boolean, optional): Set as active brand kit

**Returns:** `Promise<BrandKit>`

**Errors:**
- `BRAND_KIT_CREATE_FAILED`: Failed to create brand kit

**Note:** Setting `is_active: true` automatically deactivates other brand kits for the account.

**Example:**
```typescript
const brand = await createBrandKit({
  account_id: 'account-123',
  name: 'Acme Corp Brand',
  brand_colors: ['#FF5733', '#33FF57', '#3357FF'],
  font_primary: 'Montserrat',
  font_secondary: 'Open Sans',
  logo_url: 'https://storage.example.com/logo.png',
  is_active: true
});
```

---

### updateBrandKit(id, updates)

Updates a brand kit.

**Parameters:**
- `id` (string): Brand kit ID
- `updates` (Partial<BrandKit>): Fields to update

**Returns:** `Promise<BrandKit>`

**Errors:**
- `BRAND_KIT_NOT_FOUND`: Brand kit not found

---

### deleteBrandKit(id)

Deletes a brand kit.

**Parameters:**
- `id` (string): Brand kit ID

**Returns:** `Promise<void>`

---

### uploadBrandAsset(asset)

Uploads a brand asset (logo, intro, outro, watermark, music).

**Parameters:**
- `asset: NewBrandAsset`
  - `brand_kit_id` (string): Parent brand kit ID
  - `asset_type` ('logo' | 'intro' | 'outro' | 'watermark' | 'music'): Asset type
  - `asset_url` (string): URL to asset file
  - `asset_name` (string): Display name
  - `metadata` (object, optional): Additional metadata

**Returns:** `Promise<BrandAsset>`

**Errors:**
- `BRAND_ASSET_UPLOAD_FAILED`: Failed to upload asset

**Example:**
```typescript
const intro = await uploadBrandAsset({
  brand_kit_id: 'brand-123',
  asset_type: 'intro',
  asset_url: 'https://storage.example.com/intro.mp4',
  asset_name: 'Company Intro 5s'
});
```

---

### getBrandAssets(brandKitId)

Gets all assets for a brand kit.

**Parameters:**
- `brandKitId` (string): Brand kit ID

**Returns:** `Promise<BrandAsset[]>`

---

### deleteBrandAsset(id)

Deletes a brand asset.

**Parameters:**
- `id` (string): Asset ID

**Returns:** `Promise<void>`

---

## 5. Social Posting

**Location:** `src/lib/socialPosting.ts`

Manages scheduled social media posts across multiple platforms.

### schedulePost(post)

Schedules a new social media post.

**Parameters:**
- `post: NewScheduledPost`
  - `account_id` (string): Account ID
  - `deliverable_id` (string): Associated deliverable
  - `platform` ('tiktok' | 'instagram' | 'youtube' | 'x' | 'facebook' | 'linkedin'): Platform
  - `scheduled_time` (string): ISO 8601 datetime
  - `caption` (string): Post caption
  - `hashtags` (string[], optional): Hashtags
  - `status` (string, optional): Default 'scheduled'
  - `max_retries` (number, optional): Default 3

**Returns:** `Promise<ScheduledPost>`

**Errors:**
- `POST_SCHEDULE_FAILED`: Failed to schedule post

**Example:**
```typescript
const post = await schedulePost({
  account_id: 'account-123',
  deliverable_id: 'deliverable-456',
  platform: 'tiktok',
  scheduled_time: '2026-02-15T14:00:00Z',
  caption: 'Check out our new product launch! 🚀',
  hashtags: ['ProductLaunch', 'Innovation', 'TechNews']
});
```

---

### getScheduledPosts(filters?)

Gets scheduled posts with optional filters.

**Parameters:**
- `filters` (object, optional):
  - `deliverableId` (string): Filter by deliverable
  - `accountId` (string): Filter by account
  - `status` ('scheduled' | 'publishing' | 'published' | 'failed' | 'cancelled'): Filter by status
  - `platform` (string): Filter by platform

**Returns:** `Promise<ScheduledPost[]>`

**Example:**
```typescript
// Get all pending TikTok posts
const pendingTikToks = await getScheduledPosts({
  platform: 'tiktok',
  status: 'scheduled'
});

// Get all posts for a deliverable
const deliverablePosts = await getScheduledPosts({
  deliverableId: 'deliverable-456'
});
```

---

### getScheduledPost(id)

Gets a single scheduled post by ID.

**Parameters:**
- `id` (string): Post ID

**Returns:** `Promise<ScheduledPost | null>`

---

### updateScheduledPost(id, updates)

Updates a scheduled post.

**Parameters:**
- `id` (string): Post ID
- `updates` (Partial<ScheduledPost>): Fields to update

**Returns:** `Promise<ScheduledPost>`

**Errors:**
- `POST_NOT_FOUND`: Post not found

---

### cancelScheduledPost(id)

Cancels a scheduled post.

**Parameters:**
- `id` (string): Post ID

**Returns:** `Promise<ScheduledPost>`

---

### deleteScheduledPost(id)

Deletes a scheduled post.

**Parameters:**
- `id` (string): Post ID

**Returns:** `Promise<void>`

---

### getPostsDueForPublishing()

Gets posts scheduled for immediate publishing (used by worker/cron).

**Returns:** `Promise<ScheduledPost[]>` - Posts with status 'scheduled' and scheduled_time <= now

---

### markPostAsPublishing(id)

Marks a post as currently being published.

**Parameters:**
- `id` (string): Post ID

**Returns:** `Promise<ScheduledPost>`

---

### markPostAsPublished(id, publishedUrl)

Marks a post as successfully published.

**Parameters:**
- `id` (string): Post ID
- `publishedUrl` (string): URL of published post

**Returns:** `Promise<ScheduledPost>`

---

### markPostAsFailed(id, errorMessage)

Marks a post as failed and optionally retries.

**Parameters:**
- `id` (string): Post ID
- `errorMessage` (string): Error description

**Returns:** `Promise<ScheduledPost>`

**Note:** Automatically retries if `retry_count < max_retries`, otherwise marks as permanently failed.

---

## 6. AI Enhancements

**Location:** `src/lib/aiEnhancements.ts`

Manages AI processing jobs for captions, thumbnails, and clip suggestions.

### createAIJob(job)

Creates a new AI processing job.

**Parameters:**
- `job: NewAIProcessingJob`
  - `deliverable_id` (string): Target deliverable
  - `job_type` ('captions' | 'thumbnails' | 'clip_suggestions' | 'scene_detection'): Job type

**Returns:** `Promise<AIProcessingJob>`

**Errors:**
- `AI_JOB_CREATE_FAILED`: Failed to create job

---

### generateCaptions(deliverableId)

Creates a job to auto-generate captions/subtitles.

**Parameters:**
- `deliverableId` (string): Deliverable ID

**Returns:** `Promise<AIProcessingJob>`

**Example:**
```typescript
const captionJob = await generateCaptions('deliverable-123');
console.log(`Job ID: ${captionJob.id}, Status: ${captionJob.status}`);
```

---

### generateThumbnails(deliverableId)

Creates a job to generate thumbnail suggestions.

**Parameters:**
- `deliverableId` (string): Deliverable ID

**Returns:** `Promise<AIProcessingJob>`

---

### suggestClips(deliverableId)

Creates a job to suggest best clips from long-form content.

**Parameters:**
- `deliverableId` (string): Deliverable ID

**Returns:** `Promise<AIProcessingJob>`

---

### detectScenes(deliverableId)

Creates a job to detect scene boundaries.

**Parameters:**
- `deliverableId` (string): Deliverable ID

**Returns:** `Promise<AIProcessingJob>`

---

### getAIJobStatus(jobId)

Gets the current status of an AI job.

**Parameters:**
- `jobId` (string): Job ID

**Returns:** `Promise<AIProcessingJob | null>`

**Example:**
```typescript
const job = await getAIJobStatus('job-123');
if (job?.status === 'completed') {
  console.log('Results:', job.result_data);
}
```

---

### getAIJobs(deliverableId, jobType?)

Gets all AI jobs for a deliverable.

**Parameters:**
- `deliverableId` (string): Deliverable ID
- `jobType` (string, optional): Filter by job type

**Returns:** `Promise<AIProcessingJob[]>`

---

### updateAIJobProgress(jobId, progressPercent)

Updates job progress (0-100).

**Parameters:**
- `jobId` (string): Job ID
- `progressPercent` (number): Progress (0-100)

**Returns:** `Promise<AIProcessingJob>`

**Errors:**
- `INVALID_PROGRESS`: Progress not in 0-100 range
- `AI_JOB_NOT_FOUND`: Job not found

---

### completeAIJob(jobId, resultData)

Marks a job as completed with results.

**Parameters:**
- `jobId` (string): Job ID
- `resultData` (object): Job results

**Returns:** `Promise<AIProcessingJob>`

**Example:**
```typescript
await completeAIJob('job-123', {
  captions: [
    { start: 0, end: 2.5, text: 'Welcome to our video' },
    { start: 2.5, end: 5.0, text: 'Today we are launching' }
  ]
});
```

---

### failAIJob(jobId, errorMessage)

Marks a job as failed.

**Parameters:**
- `jobId` (string): Job ID
- `errorMessage` (string): Error description

**Returns:** `Promise<AIProcessingJob>`

---

### startAIJob(jobId)

Marks a job as processing.

**Parameters:**
- `jobId` (string): Job ID

**Returns:** `Promise<AIProcessingJob>`

---

### getPendingAIJobs(limit?)

Gets pending jobs for worker processing.

**Parameters:**
- `limit` (number, optional): Max jobs to return (default: 10)

**Returns:** `Promise<AIProcessingJob[]>`

---

## 7. Performance Tracking

**Location:** `src/lib/performanceTracking.ts`

Tracks social media analytics and engagement metrics.

### recordPostAnalytics(analytics)

Records analytics data for a published post.

**Parameters:**
- `analytics: NewPostAnalytics`
  - `post_id` (string): Scheduled post ID
  - `views` (number): View count
  - `likes` (number): Like count
  - `comments` (number): Comment count
  - `shares` (number): Share count
  - `engagement_rate` (number, optional): Auto-calculated if not provided

**Returns:** `Promise<PostAnalytics>`

**Example:**
```typescript
await recordPostAnalytics({
  post_id: 'post-123',
  views: 15000,
  likes: 1200,
  comments: 85,
  shares: 45
});
```

---

### getLatestPostAnalytics(postId)

Gets the most recent analytics for a post.

**Parameters:**
- `postId` (string): Post ID

**Returns:** `Promise<PostAnalytics | null>`

---

### getAccountPerformance(accountId, dateRange?)

Gets aggregated performance metrics for an account.

**Parameters:**
- `accountId` (string): Account ID
- `dateRange` (DateRange, optional): Filter by date range

**Returns:** `Promise<PerformanceMetrics>`

**Response Fields:**
- `total_views` (number): Sum of all views
- `total_engagement` (number): Sum of likes + comments + shares
- `average_engagement_rate` (number): Average engagement rate
- `post_count` (number): Total posts analyzed

---

### getTopPerformers(accountId, limit?, dateRange?)

Gets top-performing posts by views.

**Parameters:**
- `accountId` (string): Account ID
- `limit` (number, optional): Max posts to return (default: 10)
- `dateRange` (DateRange, optional): Filter by date range

**Returns:** `Promise<PostAnalytics[]>`

---

## 8. Templates

**Location:** `src/lib/templates.ts`

Manages video template library and application.

### getTemplates(category?, userId?)

Gets available templates (public + user's private templates).

**Parameters:**
- `category` (string, optional): Filter by category
- `userId` (string, optional): Include user's private templates

**Returns:** `Promise<VideoTemplate[]>`

**Example:**
```typescript
// Get all intro templates
const introTemplates = await getTemplates('intro');

// Get templates visible to user
const myTemplates = await getTemplates(undefined, 'user-123');
```

---

### getTemplate(id)

Gets a single template by ID.

**Parameters:**
- `id` (string): Template ID

**Returns:** `Promise<VideoTemplate | null>`

---

### createTemplate(template)

Creates a new template.

**Parameters:**
- `template: NewVideoTemplate`
  - `name` (string): Template name
  - `description` (string, optional): Template description
  - `category` ('intro' | 'outro' | 'transition' | 'full_video'): Category
  - `template_data` (object): Template configuration
  - `is_public` (boolean, optional): Public or private (default: true)
  - `created_by` (string): Creator user ID

**Returns:** `Promise<VideoTemplate>`

**Errors:**
- `TEMPLATE_CREATE_FAILED`: Failed to create template

---

### updateTemplate(id, updates)

Updates a template.

**Parameters:**
- `id` (string): Template ID
- `updates` (Partial<VideoTemplate>): Fields to update

**Returns:** `Promise<VideoTemplate>`

**Errors:**
- `TEMPLATE_NOT_FOUND`: Template not found

---

### deleteTemplate(id)

Deletes a template.

**Parameters:**
- `id` (string): Template ID

**Returns:** `Promise<void>`

---

### getTemplateParameters(templateId)

Gets customizable parameters for a template.

**Parameters:**
- `templateId` (string): Template ID

**Returns:** `Promise<TemplateParameter[]>`

---

### createTemplateParameter(parameter)

Adds a parameter to a template.

**Parameters:**
- `parameter: NewTemplateParameter`
  - `template_id` (string): Template ID
  - `parameter_name` (string): Parameter name
  - `parameter_type` ('text' | 'number' | 'color' | 'image'): Type
  - `default_value` (string, optional): Default value
  - `is_required` (boolean, optional): Required flag
  - `sort_order` (number, optional): Display order

**Returns:** `Promise<TemplateParameter>`

---

### applyTemplate(projectId, templateId, params?)

Applies a template to a project with custom parameters.

**Parameters:**
- `projectId` (string): Target project ID
- `templateId` (string): Template to apply
- `params` (object, optional): Parameter values

**Returns:** `Promise<void>`

**Errors:**
- `TEMPLATE_NOT_FOUND`: Template not found
- `MISSING_PARAMETERS`: Required parameters not provided

**Example:**
```typescript
await applyTemplate('project-123', 'template-456', {
  title: 'Product Launch',
  accentColor: '#FF5733',
  logo: 'https://storage.example.com/logo.png'
});
```

---

### rateTemplate(rating)

Submits a user rating for a template.

**Parameters:**
- `rating: NewTemplateRating`
  - `template_id` (string): Template ID
  - `user_id` (string): User ID
  - `rating` (number): Rating (1-5)

**Returns:** `Promise<TemplateRating>`

**Errors:**
- `INVALID_RATING`: Rating not between 1 and 5

**Note:** Uses upsert - updates existing rating if user already rated this template.

---

### getTemplateRatings(templateId)

Gets all ratings for a template.

**Parameters:**
- `templateId` (string): Template ID

**Returns:** `Promise<TemplateRating[]>`

---

### getPopularTemplates(limit?)

Gets most-used templates.

**Parameters:**
- `limit` (number, optional): Max templates to return (default: 10)

**Returns:** `Promise<VideoTemplate[]>`

---

## 9. Video Comments

**Location:** `src/lib/videoComments.ts`

Manages timestamped video comments and collaboration.

### addComment(comment)

Adds a timestamped comment to a deliverable.

**Parameters:**
- `comment: NewVideoComment`
  - `deliverable_id` (string): Target deliverable
  - `user_id` (string): Commenter user ID
  - `timestamp_seconds` (number): Video timestamp
  - `comment_text` (string): Comment content
  - `parent_comment_id` (string, optional): For threaded replies

**Returns:** `Promise<VideoComment>`

---

### getComments(deliverableId, includeResolved?)

Gets all comments for a deliverable.

**Parameters:**
- `deliverableId` (string): Deliverable ID
- `includeResolved` (boolean, optional): Include resolved comments (default: true)

**Returns:** `Promise<VideoComment[]>`

---

### resolveComment(commentId)

Marks a comment as resolved.

**Parameters:**
- `commentId` (string): Comment ID

**Returns:** `Promise<VideoComment>`

---

### deleteComment(commentId)

Deletes a comment.

**Parameters:**
- `commentId` (string): Comment ID

**Returns:** `Promise<void>`

---

## 10. Workflows

**Location:** `src/lib/workflows.ts`

Manages automation workflows with triggers and actions.

### getWorkflows(accountId)

Gets all workflows for an account.

**Parameters:**
- `accountId` (string): Account ID

**Returns:** `Promise<AutomationWorkflow[]>`

---

### getActiveWorkflows(accountId)

Gets only active workflows.

**Parameters:**
- `accountId` (string): Account ID

**Returns:** `Promise<AutomationWorkflow[]>`

---

### createWorkflow(workflow)

Creates a new automation workflow.

**Parameters:**
- `workflow: NewAutomationWorkflow`
  - `account_id` (string): Account ID
  - `name` (string): Workflow name
  - `description` (string, optional): Workflow description
  - `trigger_type` ('project_created' | 'video_uploaded' | 'review_submitted' | etc.): Trigger
  - `trigger_config` (object): Trigger configuration
  - `actions` (array): Array of action objects
  - `is_active` (boolean, optional): Active flag

**Returns:** `Promise<AutomationWorkflow>`

**Errors:**
- `INVALID_ACTIONS`: Workflow must have at least one action
- `WORKFLOW_CREATE_FAILED`: Failed to create workflow

**Example:**
```typescript
const workflow = await createWorkflow({
  account_id: 'account-123',
  name: 'Auto-assign new projects',
  trigger_type: 'project_created',
  trigger_config: {},
  actions: [
    {
      type: 'assign_editor',
      config: { editor_id: 'editor-456' }
    },
    {
      type: 'send_email',
      config: {
        to: 'editor@example.com',
        subject: 'New Project Assigned',
        body: 'You have been assigned a new project'
      }
    }
  ],
  is_active: true
});
```

---

### updateWorkflow(id, updates)

Updates a workflow.

**Parameters:**
- `id` (string): Workflow ID
- `updates` (Partial<AutomationWorkflow>): Fields to update

**Returns:** `Promise<AutomationWorkflow>`

**Errors:**
- `WORKFLOW_NOT_FOUND`: Workflow not found

---

### deleteWorkflow(id)

Deletes a workflow.

**Parameters:**
- `id` (string): Workflow ID

**Returns:** `Promise<void>`

---

### toggleWorkflowStatus(id, isActive)

Activates or deactivates a workflow.

**Parameters:**
- `id` (string): Workflow ID
- `isActive` (boolean): New active status

**Returns:** `Promise<AutomationWorkflow>`

---

### executeWorkflow(workflowId, triggerData?)

Manually executes a workflow.

**Parameters:**
- `workflowId` (string): Workflow ID
- `triggerData` (object, optional): Data passed to workflow

**Returns:** `Promise<WorkflowExecution>`

**Errors:**
- `WORKFLOW_NOT_FOUND`: Workflow not found
- `WORKFLOW_INACTIVE`: Workflow is not active

---

### getWorkflowExecutions(workflowId, limit?)

Gets execution history for a workflow.

**Parameters:**
- `workflowId` (string): Workflow ID
- `limit` (number, optional): Max executions to return (default: 50)

**Returns:** `Promise<WorkflowExecution[]>`

---

### getExecution(id)

Gets a single workflow execution.

**Parameters:**
- `id` (string): Execution ID

**Returns:** `Promise<WorkflowExecution | null>`

---

### updateExecutionStatus(id, status, errorMessage?)

Updates execution status.

**Parameters:**
- `id` (string): Execution ID
- `status` ('pending' | 'running' | 'completed' | 'failed' | 'cancelled'): New status
- `errorMessage` (string, optional): Error if failed

**Returns:** `Promise<WorkflowExecution>`

---

### testWorkflow(workflowId, testData?)

Validates workflow configuration without executing.

**Parameters:**
- `workflowId` (string): Workflow ID
- `testData` (object, optional): Test data

**Returns:** `Promise<{ success: boolean; errors: string[] }>`

**Example:**
```typescript
const validation = await testWorkflow('workflow-123');
if (!validation.success) {
  console.error('Workflow errors:', validation.errors);
}
```

---

## Error Handling

All API functions use the centralized `AppError` class for consistent error handling.

### AppError Class

```typescript
class AppError extends Error {
  code: string;
  statusCode: number;
  context?: Record<string, any>;
}
```

### Common Error Codes

- `DATABASE_ERROR` - Supabase database operation failed
- `AUTH_ERROR` - Authentication/authorization failed
- `VALIDATION_ERROR` - Input validation failed
- `NOT_FOUND` - Resource not found (404)
- `INVALID_INPUT` - Invalid parameter value (400)
- `PERMISSION_DENIED` - User lacks required permissions (403)

### Error Handling Example

```typescript
try {
  const review = await submitReview(reviewData);
} catch (error) {
  if (error instanceof AppError) {
    console.error(`Error [${error.code}]:`, error.message);
    console.error('Context:', error.context);
    // Handle specific error codes
    if (error.code === 'DATABASE_ERROR') {
      // Show generic error to user
    }
  } else {
    // Unexpected error
    console.error('Unexpected error:', error);
  }
}
```

---

## Authentication

All API functions require an authenticated Supabase client session. Authentication is handled via Logto integration.

### Setting Up Authentication

```typescript
import { supabase } from './lib/supabaseClient';

// After Logto authentication, the Supabase client is automatically configured
// with the user's session token

// All API calls will include the user's authentication context
const reviews = await getAllReviews(deliverableId);
```

### Row-Level Security (RLS)

All database tables have RLS policies that enforce:
- Users can only access data for their own account
- Editors can access projects assigned to them
- Admins have elevated permissions

The RLS policies are enforced at the database level, so API functions don't need to manually check permissions.

---

## Best Practices

### 1. Error Handling

Always wrap API calls in try-catch blocks:

```typescript
try {
  const result = await someAPIFunction();
  // Handle success
} catch (error) {
  // Handle error appropriately
  logger.error('Operation failed', { error });
}
```

### 2. Input Validation

Validate inputs before calling API functions:

```typescript
import { z } from 'zod';

const reviewSchema = z.object({
  deliverable_id: z.string().uuid(),
  status: z.enum(['approved', 'changes_requested']),
  feedback: z.string().optional()
});

const validatedData = reviewSchema.parse(userInput);
await submitReview(validatedData);
```

### 3. Logging

API functions automatically log operations. Add additional context when needed:

```typescript
logger.info('Starting bulk operation', { count: items.length });
```

### 4. Date Handling

Use ISO 8601 format for all dates:

```typescript
const dateRange = {
  start: new Date('2026-01-01T00:00:00Z'),
  end: new Date('2026-01-31T23:59:59Z')
};
```

### 5. Pagination

For large result sets, implement pagination:

```typescript
// Get posts in batches
let page = 0;
const pageSize = 50;

while (true) {
  const posts = await getScheduledPosts({
    accountId: 'account-123',
    limit: pageSize,
    offset: page * pageSize
  });

  if (posts.length === 0) break;

  // Process posts
  page++;
}
```

---

## Support

For questions or issues with the API:

1. Check this documentation for usage examples
2. Review the TypeScript type definitions in `src/types/features.ts`
3. Check the test files in `src/lib/__tests__/` for more examples
4. Contact the development team

---

**Last Updated:** February 6, 2026
**Version:** 2.0.0
