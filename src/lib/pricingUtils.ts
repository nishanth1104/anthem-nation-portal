// ─── Plan types (for payment matrix) ───
export type PlanId = 'song' | 'tune' | 'anthem';
export type EditComplexity = 'basic' | 'enhanced' | 'premium';
export type RushTier = 'none' | '48h' | '24h';

// Pricing matrix — single source of truth (core MRR + usage matrix)
export const PLAN_PRICING = {
  song: {
    name: 'Song',
    displayName: 'Shorts Factory',
    tagline: 'Start strong. Ship weekly.',
    description: 'Best Moments clips with burned-in subtitles. Google Drive ingestion, weekly revisions, and standard 7-day turnaround.',
    priceMonthly: 500,
    clipsPerWeek: 7,
    clipsPerMonth: 28,
    minutesPerWeek: 30,
    turnaround: '7 days',
    revisions: '1 batch / week',
    tags: ['Starter', 'High Volume'],
    features: [
      '7 clips delivered weekly',
      'Best Moments extraction',
      'Burned-in subtitles',
      'Google Drive ingestion',
      '30 min source footage / week',
      '7-day standard turnaround',
    ],
    extraClipPrice: 25,
    setupFee: 250,
  },
  tune: {
    name: 'Tune',
    displayName: 'Channel Ops',
    tagline: 'The default close. Full stack.',
    description: 'Everything in Song plus highlight montages, long-form cleanup, and enhanced caption styling.',
    priceMonthly: 1300,
    clipsPerWeek: 10,
    clipsPerMonth: 40,
    minutesPerWeek: 30,
    turnaround: '7 days',
    revisions: '1 batch / week',
    montagesPerMonth: 1,
    longformPerMonth: 1,
    longformMinutes: 20,
    tags: ['Mixed Media', 'Best Value'],
    features: [
      '10 clips delivered weekly',
      'Best Moments + caption styling',
      '1 highlight montage / month',
      '1 long-form cleanup / month (20 min)',
      '30 min source footage / week',
      '7-day standard turnaround',
    ],
    extraClipPrice: 22,
    extraLongformPrice: 150,
    extraLongformUnitMinutes: 20,
    setupFee: 500,
  },
  anthem: {
    name: 'Anthem',
    displayName: 'Full Machine',
    tagline: 'Priority lane. Maximum output.',
    description: 'Double the clips, double the montages, priority queue. Built for creators who ship constantly.',
    priceMonthly: 2500,
    clipsPerWeek: 20,
    clipsPerMonth: 80,
    minutesPerWeek: 60,
    turnaround: 'Priority',
    revisions: '1 batch / week',
    montagesPerMonth: 2,
    longformPerMonth: 2,
    longformMinutes: 30,
    tags: ['High Margin', 'Priority Lane'],
    features: [
      '20 clips delivered weekly',
      'Best Moments + full styling',
      '2 highlight montages / month',
      '2 long-form cleanups / month (30 min)',
      '60 min source footage / week',
      'Priority turnaround lane',
    ],
    extraClipPrice: 18,
    extraLongformPrice: 200,
    extraLongformUnitMinutes: 30,
    setupFee: 500,
    priorityLane: true,
  },
} as const;

// Source video length overage (per additional source minutes, billed weekly)
// Included: Song/Tune 30 min/week, Anthem 60 min/week
// $2/min 31–60, $1.50/min 61–120, $1/min 121+
export function calculateSourceLengthOverage(sourceMinutes: number, planId: PlanId): number {
  // Validation
  if (sourceMinutes < 0 || !Number.isFinite(sourceMinutes)) {
    throw new Error('Invalid source minutes: must be a non-negative finite number');
  }
  if (!['song', 'tune', 'anthem'].includes(planId)) {
    throw new Error(`Invalid plan ID: ${planId}`);
  }

  const limit = planId === 'anthem' ? 60 : 30;
  if (sourceMinutes <= limit) return 0;
  const overage = sourceMinutes - limit;
  let cost = 0;
  if (overage <= 30) cost = overage * 2;
  else if (overage <= 90) cost = 30 * 2 + (overage - 30) * 1.5;
  else cost = 30 * 2 + 60 * 1.5 + (overage - 90) * 1;
  return Math.round(cost);
}

// Legacy alias
export function calculateOverageEstimate(estMinutes: number, planLimit: number): number {
  const planId: PlanId = planLimit >= 60 ? 'anthem' : 'tune';
  return calculateSourceLengthOverage(estMinutes, planId);
}

// Distribution add-on: $10 per clip per platform (linear)
export const DISTRIBUTION_RATE_PER_CLIP_PER_PLATFORM = 10;
export function distributionCost(clipsPerMonth: number, platformCount: number): number {
  // Validation
  if (clipsPerMonth < 0 || !Number.isFinite(clipsPerMonth)) {
    throw new Error('Invalid clips per month: must be a non-negative finite number');
  }
  if (platformCount < 0 || !Number.isFinite(platformCount)) {
    throw new Error('Invalid platform count: must be a non-negative finite number');
  }

  return clipsPerMonth * platformCount * DISTRIBUTION_RATE_PER_CLIP_PER_PLATFORM;
}

// Rush (fast-track) fees — max 5 rush clips per client per week
export const RUSH_FEES = { '24h': 50, '48h': 25, none: 0 } as const;
export const RUSH_CLIPS_MAX_PER_WEEK = 5;

// Edit complexity add-on per clip (Basic included)
export const EDIT_COMPLEXITY_ADDON: Record<EditComplexity, number> = { basic: 0, enhanced: 10, premium: 25 };

// Revision overage: $15 per clip or $75 per revision hour
export const REVISION_EXTRA_PER_CLIP = 15;
export const REVISION_EXTRA_PER_HOUR = 75;

// SEO / captions
export const SEO_SHORT_FORM_PER_WEEK = 50;
export const SEO_SHORT_FORM_PER_CLIP = 5;
export const SEO_LONG_FORM_PER_VIDEO = 150;
export const SEO_CHAPTERS_ADDON = 50;
export const THUMBNAIL_PER_VIDEO = 25;
export const THUMBNAIL_MONTHLY_10 = 75;

// ─── Payment matrix calculator (weekly then ×4.33 for monthly) ───
export interface PaymentMatrixInputs {
  planId: PlanId;
  clipsThisWeek: number;
  platformCount: number;
  sourceMinutesThisWeek: number;
  editComplexity: EditComplexity;
  rushClips24h: number;
  rushClips48h: number;
  extraRevisionClips?: number;
  seoShortForm?: boolean;
  seoLongFormCount?: number;
  thumbnailStandalone?: number;
}

export interface PaymentMatrixOutput {
  mrrCents: number;
  clipOverageCents: number;
  sourceLengthOverageCents: number;
  distributionCents: number;
  complexityAddonCents: number;
  rushCents: number;
  revisionOverageCents: number;
  seoAddonCents: number;
  thumbnailCents: number;
  weeklyTotalCents: number;
  monthlyProjectedCents: number;
}

export function computePaymentMatrix(inputs: PaymentMatrixInputs): PaymentMatrixOutput {
  // Validation
  if (!['song', 'tune', 'anthem'].includes(inputs.planId)) {
    throw new Error(`Invalid plan ID: ${inputs.planId}`);
  }
  if (inputs.clipsThisWeek < 0 || !Number.isFinite(inputs.clipsThisWeek)) {
    throw new Error('Invalid clips this week: must be a non-negative finite number');
  }
  if (inputs.platformCount < 0 || !Number.isFinite(inputs.platformCount)) {
    throw new Error('Invalid platform count: must be a non-negative finite number');
  }
  if (inputs.sourceMinutesThisWeek < 0 || !Number.isFinite(inputs.sourceMinutesThisWeek)) {
    throw new Error('Invalid source minutes: must be a non-negative finite number');
  }
  if (!['basic', 'enhanced', 'premium'].includes(inputs.editComplexity)) {
    throw new Error(`Invalid edit complexity: ${inputs.editComplexity}`);
  }
  if (inputs.rushClips24h < 0 || !Number.isFinite(inputs.rushClips24h)) {
    throw new Error('Invalid rush clips 24h: must be a non-negative finite number');
  }
  if (inputs.rushClips48h < 0 || !Number.isFinite(inputs.rushClips48h)) {
    throw new Error('Invalid rush clips 48h: must be a non-negative finite number');
  }

  const plan = PLAN_PRICING[inputs.planId];
  const clipIncluded = plan.clipsPerWeek;
  const clipOverage = Math.max(0, inputs.clipsThisWeek - clipIncluded);
  const clipOverageCents = clipOverage * plan.extraClipPrice * 100;

  const sourceLengthOverageCents = calculateSourceLengthOverage(inputs.sourceMinutesThisWeek, inputs.planId) * 100;

  const clipsPerMonth = Math.round(inputs.clipsThisWeek * 4.33);
  const distributionCents = distributionCost(clipsPerMonth, inputs.platformCount) * 100;

  const complexityPerClip = EDIT_COMPLEXITY_ADDON[inputs.editComplexity];
  const complexityAddonCents = inputs.clipsThisWeek * complexityPerClip * 100;

  const rush24 = Math.min(inputs.rushClips24h, RUSH_CLIPS_MAX_PER_WEEK) * RUSH_FEES['24h'] * 100;
  const rush48 = Math.min(inputs.rushClips48h, RUSH_CLIPS_MAX_PER_WEEK) * RUSH_FEES['48h'] * 100;
  const rushCents = rush24 + rush48;

  const revisionOverageCents = (inputs.extraRevisionClips ?? 0) * REVISION_EXTRA_PER_CLIP * 100;

  let seoAddonCents = 0;
  if (inputs.seoShortForm) seoAddonCents += SEO_SHORT_FORM_PER_WEEK * 100;
  if (inputs.seoLongFormCount) seoAddonCents += inputs.seoLongFormCount * SEO_LONG_FORM_PER_VIDEO * 100;

  const thumbnailCents = (inputs.thumbnailStandalone ?? 0) * THUMBNAIL_PER_VIDEO * 100;

  const weeklyVariableCents =
    clipOverageCents +
    sourceLengthOverageCents +
    complexityAddonCents +
    rushCents +
    revisionOverageCents +
    (inputs.seoShortForm ? SEO_SHORT_FORM_PER_WEEK * 100 : 0) +
    (inputs.seoLongFormCount ?? 0) * SEO_LONG_FORM_PER_VIDEO * 100 +
    (inputs.thumbnailStandalone ?? 0) * THUMBNAIL_PER_VIDEO * 100;

  const weeklyVariableCentsRounded = Math.round(weeklyVariableCents);
  const monthlyProjectedCents =
    Math.round(plan.priceMonthly * 100 + weeklyVariableCentsRounded * 4.33) + distributionCents;

  return {
    mrrCents: plan.priceMonthly * 100,
    clipOverageCents,
    sourceLengthOverageCents,
    distributionCents,
    complexityAddonCents,
    rushCents,
    revisionOverageCents,
    seoAddonCents,
    thumbnailCents,
    weeklyTotalCents: weeklyVariableCentsRounded,
    monthlyProjectedCents,
  };
}

// Platform display mapping
export const PLATFORM_CONFIG = {
    tiktok: { key: 'tiktok', label: 'TikTok' },
    instagram: { key: 'instagram', label: 'Instagram' },
    youtube_shorts: { key: 'youtube_shorts', label: 'YouTube' },
    x: { key: 'x', label: 'X' }
} as const;

export type PlatformKey = keyof typeof PLATFORM_CONFIG;

// Format display labels
export const FORMAT_LABELS = {
    short: 'Short-form',
    mixed: 'Long+Short',
    long: 'Long-form'
} as const;

// Validate Google Drive URL
export function validateDriveUrl(url: string): { valid: boolean; normalized?: string; error?: string } {
    const trimmed = url.trim();

    if (!trimmed) {
        return { valid: false, error: 'Drive URL is required' };
    }

    if (!trimmed.includes('drive.google.com')) {
        return { valid: false, error: 'Must be a Google Drive URL' };
    }

    if (!trimmed.includes('/folders/') && !trimmed.includes('id=')) {
        return { valid: false, error: 'Must be a folder link' };
    }

    // Normalize: remove query params except essential ones
    try {
        const urlObj = new URL(trimmed);
        const normalized = `${urlObj.origin}${urlObj.pathname}`;
        return { valid: true, normalized };
    } catch {
        return { valid: false, error: 'Invalid URL format' };
    }
}
