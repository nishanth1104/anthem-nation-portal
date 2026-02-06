/**
 * Mock data for demo mode
 * Provides realistic test data for all features
 */

// Mock User Profile
export const mockProfile = {
  id: 'mock-profile-1',
  userId: 'mock-user-1',
  email: 'demo@anthemnation.com',
  fullName: 'Demo User',
  displayName: 'Demo',
  companyName: 'Anthem Nation Demo',
  accountId: 'mock-account-1',
  role: 'admin',
  timezone: 'America/New_York',
  avatarUrl: null,
  emailNotifications: true,
  marketingEmails: false,
  weeklyDigest: true,
  clipsPerWeek: 10,
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
};

// Mock Projects
export const mockProjects = [
  {
    id: 'project-1',
    account_id: 'mock-account-1',
    name: 'Q1 Marketing Campaign',
    description: 'Video content for Q1 product launches',
    status: 'in_progress',
    priority: 'high',
    content_type: 'marketing',
    primary_platform: 'youtube',
    frequency: 'weekly',
    clips_per_week: 3,
    turnaround_sla: '3_5_days',
    created_at: '2024-01-15T00:00:00Z',
    updated_at: '2024-02-01T00:00:00Z',
  },
  {
    id: 'project-2',
    account_id: 'mock-account-1',
    name: 'Social Media Shorts',
    description: 'Daily TikTok and Instagram Reels',
    status: 'active',
    priority: 'medium',
    content_type: 'social',
    primary_platform: 'tiktok',
    frequency: 'daily',
    clips_per_week: 7,
    turnaround_sla: '24_48h',
    created_at: '2024-01-10T00:00:00Z',
    updated_at: '2024-02-05T00:00:00Z',
  },
  {
    id: 'project-3',
    account_id: 'mock-account-1',
    name: 'Tutorial Series',
    description: 'Educational content for YouTube',
    status: 'planning',
    priority: 'low',
    content_type: 'educational',
    primary_platform: 'youtube',
    frequency: 'biweekly',
    clips_per_week: 1,
    turnaround_sla: '3_5_days',
    created_at: '2024-02-01T00:00:00Z',
    updated_at: '2024-02-06T00:00:00Z',
  },
];

// Mock Deliverables
export const mockDeliverables = [
  {
    id: 'deliverable-1',
    project_id: 'project-1',
    title: 'Product Launch Video',
    description: 'Main promotional video for new product',
    status: 'completed',
    file_url: 'https://example.com/video1.mp4',
    thumbnail_url: 'https://via.placeholder.com/640x360',
    duration_seconds: 90,
    format: 'mp4',
    resolution: '1920x1080',
    created_at: '2024-01-20T00:00:00Z',
    updated_at: '2024-01-25T00:00:00Z',
  },
  {
    id: 'deliverable-2',
    project_id: 'project-2',
    title: 'Morning Motivation Reel',
    description: 'Short motivational content',
    status: 'in_review',
    file_url: 'https://example.com/video2.mp4',
    thumbnail_url: 'https://via.placeholder.com/640x360',
    duration_seconds: 30,
    format: 'mp4',
    resolution: '1080x1920',
    created_at: '2024-02-05T00:00:00Z',
    updated_at: '2024-02-06T00:00:00Z',
  },
];

// Mock Calendar Entries
export const mockCalendarEntries = [
  {
    id: 'calendar-1',
    account_id: 'mock-account-1',
    project_id: 'project-1',
    scheduled_date: '2024-02-15',
    deliverable_id: 'deliverable-1',
    status: 'planned',
    notes: 'Launch day for new product',
    created_at: '2024-02-01T00:00:00Z',
    updated_at: '2024-02-01T00:00:00Z',
  },
  {
    id: 'calendar-2',
    account_id: 'mock-account-1',
    project_id: 'project-2',
    scheduled_date: '2024-02-10',
    deliverable_id: 'deliverable-2',
    status: 'in_progress',
    notes: 'Daily social post',
    created_at: '2024-02-05T00:00:00Z',
    updated_at: '2024-02-06T00:00:00Z',
  },
];

// Mock Brand Kits
export const mockBrandKits = [
  {
    id: 'brand-1',
    account_id: 'mock-account-1',
    name: 'Primary Brand',
    logo_url: 'https://via.placeholder.com/200x200',
    primary_color: '#FF5733',
    secondary_color: '#33C4FF',
    accent_color: '#FFD700',
    font_family: 'Inter',
    style_guide_url: null,
    template_preferences: {},
    is_active: true,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  },
  {
    id: 'brand-2',
    account_id: 'mock-account-1',
    name: 'Holiday Brand',
    logo_url: 'https://via.placeholder.com/200x200',
    primary_color: '#C41E3A',
    secondary_color: '#165B33',
    accent_color: '#FFFFFF',
    font_family: 'Roboto',
    style_guide_url: null,
    template_preferences: {},
    is_active: false,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  },
];

// Mock Templates
export const mockTemplates = [
  {
    id: 'template-1',
    name: 'Product Showcase',
    category: 'marketing',
    description: 'Professional product demonstration template',
    thumbnail_url: 'https://via.placeholder.com/320x180',
    template_data: {},
    is_public: true,
    created_by: 'mock-user-1',
    usage_count: 45,
    average_rating: 4.5,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  },
  {
    id: 'template-2',
    name: 'Social Media Short',
    category: 'social',
    description: 'Quick vertical video template for social media',
    thumbnail_url: 'https://via.placeholder.com/320x180',
    template_data: {},
    is_public: true,
    created_by: 'mock-user-1',
    usage_count: 120,
    average_rating: 4.8,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  },
  {
    id: 'template-3',
    name: 'Tutorial Layout',
    category: 'educational',
    description: 'Professional tutorial template with captions',
    thumbnail_url: 'https://via.placeholder.com/320x180',
    template_data: {},
    is_public: true,
    created_by: 'mock-user-1',
    usage_count: 67,
    average_rating: 4.3,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  },
];

// Mock Scheduled Posts
export const mockScheduledPosts = [
  {
    id: 'post-1',
    deliverable_id: 'deliverable-1',
    account_id: 'mock-account-1',
    platform: 'tiktok',
    scheduled_time: '2024-02-15T10:00:00Z',
    post_caption: 'Check out our new product! 🚀 #ProductLaunch #Innovation',
    hashtags: ['ProductLaunch', 'Innovation', 'NewRelease'],
    status: 'scheduled',
    published_url: null,
    error_message: null,
    retry_count: 0,
    created_at: '2024-02-10T00:00:00Z',
    updated_at: '2024-02-10T00:00:00Z',
  },
  {
    id: 'post-2',
    deliverable_id: 'deliverable-2',
    account_id: 'mock-account-1',
    platform: 'instagram',
    scheduled_time: '2024-02-10T08:00:00Z',
    post_caption: 'Morning motivation to start your day right! ✨',
    hashtags: ['Motivation', 'MorningVibes', 'Success'],
    status: 'published',
    published_url: 'https://instagram.com/p/mock123',
    error_message: null,
    retry_count: 0,
    created_at: '2024-02-09T00:00:00Z',
    updated_at: '2024-02-10T08:05:00Z',
  },
];

// Mock Analytics Data
export const mockAnalytics = {
  editorStats: [
    { editor_id: 'editor-1', editor_name: 'John Doe', clips_edited: 45, avg_rating: 4.5 },
    { editor_id: 'editor-2', editor_name: 'Jane Smith', clips_edited: 38, avg_rating: 4.8 },
    { editor_id: 'editor-3', editor_name: 'Bob Johnson', clips_edited: 52, avg_rating: 4.3 },
  ],
  projectVelocity: {
    total_projects: 25,
    in_pipeline: 8,
    completed: 15,
    bottlenecks: ['Review stage has 5 pending items'],
  },
  revenueMetrics: {
    mrr: 15000,
    arr: 180000,
    arpu: 500,
    churn_rate: 3.5,
  },
  slaCompliance: {
    on_time: 42,
    late: 8,
    compliance_percentage: 84,
    avg_turnaround_hours: 68,
  },
};

// Mock Performance Data
export const mockPerformance = {
  total_views: 125000,
  total_engagement: 8500,
  engagement_rate: 6.8,
  top_platform: 'TikTok',
  growth_rate: 15.3,
};

// Mock Workflows
export const mockWorkflows = [
  {
    id: 'workflow-1',
    account_id: 'mock-account-1',
    name: 'Auto-approve simple edits',
    description: 'Automatically approve deliverables under 30 seconds',
    trigger_type: 'deliverable_uploaded',
    trigger_conditions: { duration_max: 30 },
    actions: [
      { type: 'auto_approve', config: {} },
      { type: 'send_notification', config: { message: 'Auto-approved' } },
    ],
    is_active: true,
    created_by: 'mock-user-1',
    created_at: '2024-01-15T00:00:00Z',
    updated_at: '2024-01-15T00:00:00Z',
  },
  {
    id: 'workflow-2',
    account_id: 'mock-account-1',
    name: 'Schedule social posts',
    description: 'Auto-schedule approved deliverables to social media',
    trigger_type: 'deliverable_approved',
    trigger_conditions: {},
    actions: [
      { type: 'schedule_post', config: { platforms: ['tiktok', 'instagram'] } },
    ],
    is_active: false,
    created_by: 'mock-user-1',
    created_at: '2024-01-20T00:00:00Z',
    updated_at: '2024-02-01T00:00:00Z',
  },
];

// Mock Accounts Data
export const mockAccounts = [
  {
    id: 'mock-account-1',
    name: 'Anthem Nation Demo',
    subscription_tier: 'anthem',
    clips_per_week: 10,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  },
];
