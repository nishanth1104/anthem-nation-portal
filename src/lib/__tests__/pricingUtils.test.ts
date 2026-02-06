import { describe, it, expect } from 'vitest';
import {
  calculateSourceLengthOverage,
  calculateOverageEstimate,
  distributionCost,
  computePaymentMatrix,
  validateDriveUrl,
  type PlanId,
  type PaymentMatrixInputs,
} from '../pricingUtils';

describe('calculateSourceLengthOverage', () => {
  describe('anthem plan (60 min limit)', () => {
    it('returns 0 when under limit', () => {
      expect(calculateSourceLengthOverage(30, 'anthem')).toBe(0);
      expect(calculateSourceLengthOverage(60, 'anthem')).toBe(0);
    });

    it('calculates overage for 31-90 minutes correctly (60+30 @ $2/min)', () => {
      expect(calculateSourceLengthOverage(61, 'anthem')).toBe(2); // 1 min @ $2
      expect(calculateSourceLengthOverage(75, 'anthem')).toBe(30); // 15 min @ $2
      expect(calculateSourceLengthOverage(90, 'anthem')).toBe(60); // 30 min @ $2
    });

    it('calculates overage for 91-150 minutes correctly (60+30@$2 + 31-60@$1.5)', () => {
      expect(calculateSourceLengthOverage(91, 'anthem')).toBe(62); // 30*$2 + 1*$1.5 = 60 + 1.5 = 61.5 → 62
      expect(calculateSourceLengthOverage(120, 'anthem')).toBe(105); // 30*$2 + 30*$1.5 = 60 + 45 = 105
      expect(calculateSourceLengthOverage(150, 'anthem')).toBe(150); // 30*$2 + 60*$1.5 = 60 + 90 = 150
    });

    it('calculates overage for 151+ minutes correctly (all tiers)', () => {
      expect(calculateSourceLengthOverage(151, 'anthem')).toBe(151); // 30*$2 + 60*$1.5 + 1*$1 = 60 + 90 + 1 = 151
      expect(calculateSourceLengthOverage(180, 'anthem')).toBe(180); // 30*$2 + 60*$1.5 + 30*$1 = 60 + 90 + 30 = 180
    });
  });

  describe('song/tune plans (30 min limit)', () => {
    it('returns 0 when under limit', () => {
      expect(calculateSourceLengthOverage(15, 'song')).toBe(0);
      expect(calculateSourceLengthOverage(30, 'tune')).toBe(0);
    });

    it('calculates overage for 31-60 minutes correctly', () => {
      expect(calculateSourceLengthOverage(31, 'song')).toBe(2); // 1 min @ $2
      expect(calculateSourceLengthOverage(45, 'tune')).toBe(30); // 15 min @ $2
      expect(calculateSourceLengthOverage(60, 'song')).toBe(60); // 30 min @ $2
    });

    it('calculates overage for 61-120 minutes correctly', () => {
      expect(calculateSourceLengthOverage(61, 'tune')).toBe(62); // 30*$2 + 1*$1.5 = 61.5 → 62
      expect(calculateSourceLengthOverage(90, 'song')).toBe(105); // 30*$2 + 30*$1.5 = 105
      // 120 - 30 = 90 overage: First 30 @ $2 = $60, Next 60 @ $1.5 = $90, Total = $150
      expect(calculateSourceLengthOverage(120, 'tune')).toBe(150);
    });

    it('calculates overage for 121+ minutes correctly', () => {
      expect(calculateSourceLengthOverage(121, 'song')).toBe(151); // 30*$2 + 60*$1.5 + 1*$1 = 151
      expect(calculateSourceLengthOverage(150, 'tune')).toBe(180); // 30*$2 + 60*$1.5 + 30*$1 = 180
    });
  });

  describe('validation', () => {
    it('throws on negative source minutes', () => {
      expect(() => calculateSourceLengthOverage(-5, 'song')).toThrow('Invalid source minutes');
    });

    it('throws on non-finite source minutes', () => {
      expect(() => calculateSourceLengthOverage(NaN, 'tune')).toThrow('Invalid source minutes');
      expect(() => calculateSourceLengthOverage(Infinity, 'anthem')).toThrow('Invalid source minutes');
    });

    it('throws on invalid plan ID', () => {
      expect(() => calculateSourceLengthOverage(60, 'invalid' as PlanId)).toThrow('Invalid plan ID');
    });
  });
});

describe('calculateOverageEstimate (legacy)', () => {
  it('delegates to calculateSourceLengthOverage correctly', () => {
    expect(calculateOverageEstimate(90, 60)).toBe(calculateSourceLengthOverage(90, 'anthem'));
    expect(calculateOverageEstimate(90, 30)).toBe(calculateSourceLengthOverage(90, 'tune'));
  });
});

describe('distributionCost', () => {
  it('calculates cost correctly', () => {
    expect(distributionCost(28, 1)).toBe(280); // 28 clips * 1 platform * $10
    expect(distributionCost(28, 2)).toBe(560); // 28 clips * 2 platforms * $10
    expect(distributionCost(40, 3)).toBe(1200); // 40 clips * 3 platforms * $10
  });

  it('returns 0 for no clips or no platforms', () => {
    expect(distributionCost(0, 2)).toBe(0);
    expect(distributionCost(28, 0)).toBe(0);
    expect(distributionCost(0, 0)).toBe(0);
  });

  describe('validation', () => {
    it('throws on negative clips per month', () => {
      expect(() => distributionCost(-5, 2)).toThrow('Invalid clips per month');
    });

    it('throws on negative platform count', () => {
      expect(() => distributionCost(28, -1)).toThrow('Invalid platform count');
    });

    it('throws on non-finite values', () => {
      expect(() => distributionCost(NaN, 2)).toThrow('Invalid clips per month');
      expect(() => distributionCost(28, Infinity)).toThrow('Invalid platform count');
    });
  });
});

describe('computePaymentMatrix', () => {
  it('calculates basic song plan correctly with no overages', () => {
    const inputs: PaymentMatrixInputs = {
      planId: 'song',
      clipsThisWeek: 7,
      platformCount: 0,
      sourceMinutesThisWeek: 30,
      editComplexity: 'basic',
      rushClips24h: 0,
      rushClips48h: 0,
    };

    const result = computePaymentMatrix(inputs);

    expect(result.mrrCents).toBe(50000); // $500 * 100
    expect(result.clipOverageCents).toBe(0); // No overage
    expect(result.sourceLengthOverageCents).toBe(0); // At limit
    expect(result.distributionCents).toBe(0); // No platforms
    expect(result.complexityAddonCents).toBe(0); // Basic complexity
    expect(result.rushCents).toBe(0); // No rush
  });

  it('calculates clip overage correctly', () => {
    const inputs: PaymentMatrixInputs = {
      planId: 'song',
      clipsThisWeek: 10, // 3 clips over limit
      platformCount: 0,
      sourceMinutesThisWeek: 30,
      editComplexity: 'basic',
      rushClips24h: 0,
      rushClips48h: 0,
    };

    const result = computePaymentMatrix(inputs);

    expect(result.clipOverageCents).toBe(7500); // 3 clips * $25 * 100
  });

  it('calculates source length overage correctly', () => {
    const inputs: PaymentMatrixInputs = {
      planId: 'tune',
      clipsThisWeek: 10,
      platformCount: 0,
      sourceMinutesThisWeek: 45, // 15 min over limit
      editComplexity: 'basic',
      rushClips24h: 0,
      rushClips48h: 0,
    };

    const result = computePaymentMatrix(inputs);

    expect(result.sourceLengthOverageCents).toBe(3000); // 15 min * $2 * 100
  });

  it('calculates distribution costs correctly', () => {
    const inputs: PaymentMatrixInputs = {
      planId: 'anthem',
      clipsThisWeek: 20,
      platformCount: 2,
      sourceMinutesThisWeek: 60,
      editComplexity: 'basic',
      rushClips24h: 0,
      rushClips48h: 0,
    };

    const result = computePaymentMatrix(inputs);

    // 20 clips/week * 4.33 = ~87 clips/month * 2 platforms * $10
    const expectedClipsPerMonth = Math.round(20 * 4.33);
    expect(result.distributionCents).toBe(expectedClipsPerMonth * 2 * 10 * 100);
  });

  it('calculates complexity addon correctly', () => {
    const inputs: PaymentMatrixInputs = {
      planId: 'song',
      clipsThisWeek: 7,
      platformCount: 0,
      sourceMinutesThisWeek: 30,
      editComplexity: 'enhanced', // $10 per clip
      rushClips24h: 0,
      rushClips48h: 0,
    };

    const result = computePaymentMatrix(inputs);

    expect(result.complexityAddonCents).toBe(7000); // 7 clips * $10 * 100
  });

  it('calculates rush fees correctly', () => {
    const inputs: PaymentMatrixInputs = {
      planId: 'tune',
      clipsThisWeek: 10,
      platformCount: 0,
      sourceMinutesThisWeek: 30,
      editComplexity: 'basic',
      rushClips24h: 2, // $50 each
      rushClips48h: 3, // $25 each
    };

    const result = computePaymentMatrix(inputs);

    expect(result.rushCents).toBe(17500); // (2 * $50 + 3 * $25) * 100 = $175
  });

  it('caps rush clips at 5 per week', () => {
    const inputs: PaymentMatrixInputs = {
      planId: 'song',
      clipsThisWeek: 7,
      platformCount: 0,
      sourceMinutesThisWeek: 30,
      editComplexity: 'basic',
      rushClips24h: 10, // Should cap at 5
      rushClips48h: 0,
    };

    const result = computePaymentMatrix(inputs);

    expect(result.rushCents).toBe(25000); // 5 * $50 * 100 (capped)
  });

  it('calculates revision overage correctly', () => {
    const inputs: PaymentMatrixInputs = {
      planId: 'anthem',
      clipsThisWeek: 20,
      platformCount: 0,
      sourceMinutesThisWeek: 60,
      editComplexity: 'basic',
      rushClips24h: 0,
      rushClips48h: 0,
      extraRevisionClips: 5,
    };

    const result = computePaymentMatrix(inputs);

    expect(result.revisionOverageCents).toBe(7500); // 5 clips * $15 * 100
  });

  describe('validation', () => {
    it('throws on invalid plan ID', () => {
      const inputs: PaymentMatrixInputs = {
        planId: 'invalid' as PlanId,
        clipsThisWeek: 7,
        platformCount: 0,
        sourceMinutesThisWeek: 30,
        editComplexity: 'basic',
        rushClips24h: 0,
        rushClips48h: 0,
      };

      expect(() => computePaymentMatrix(inputs)).toThrow('Invalid plan ID');
    });

    it('throws on negative clips', () => {
      const inputs: PaymentMatrixInputs = {
        planId: 'song',
        clipsThisWeek: -5,
        platformCount: 0,
        sourceMinutesThisWeek: 30,
        editComplexity: 'basic',
        rushClips24h: 0,
        rushClips48h: 0,
      };

      expect(() => computePaymentMatrix(inputs)).toThrow('Invalid clips this week');
    });

    it('throws on invalid edit complexity', () => {
      const inputs: PaymentMatrixInputs = {
        planId: 'song',
        clipsThisWeek: 7,
        platformCount: 0,
        sourceMinutesThisWeek: 30,
        editComplexity: 'invalid' as any,
        rushClips24h: 0,
        rushClips48h: 0,
      };

      expect(() => computePaymentMatrix(inputs)).toThrow('Invalid edit complexity');
    });
  });
});

describe('validateDriveUrl', () => {
  it('validates correct Google Drive folder URLs', () => {
    const result1 = validateDriveUrl('https://drive.google.com/drive/folders/abc123');
    expect(result1.valid).toBe(true);
    expect(result1.normalized).toBe('https://drive.google.com/drive/folders/abc123');

    const result2 = validateDriveUrl('https://drive.google.com/drive/u/0/folders/xyz789?usp=sharing');
    expect(result2.valid).toBe(true);
    expect(result2.normalized).toBeDefined();
  });

  it('rejects empty URLs', () => {
    const result = validateDriveUrl('');
    expect(result.valid).toBe(false);
    expect(result.error).toBe('Drive URL is required');
  });

  it('rejects non-Google Drive URLs', () => {
    const result = validateDriveUrl('https://dropbox.com/folder/abc');
    expect(result.valid).toBe(false);
    expect(result.error).toBe('Must be a Google Drive URL');
  });

  it('rejects file links (not folder links)', () => {
    const result = validateDriveUrl('https://drive.google.com/file/d/abc123/view');
    expect(result.valid).toBe(false);
    expect(result.error).toBe('Must be a folder link');
  });

  it('normalizes URLs by removing query params', () => {
    const result = validateDriveUrl('https://drive.google.com/drive/folders/abc?usp=sharing&foo=bar');
    expect(result.valid).toBe(true);
    expect(result.normalized).toBe('https://drive.google.com/drive/folders/abc');
  });

  it('handles whitespace', () => {
    const result = validateDriveUrl('  https://drive.google.com/drive/folders/abc123  ');
    expect(result.valid).toBe(true);
  });

  it('rejects malformed URLs', () => {
    const result = validateDriveUrl('not a url at all');
    expect(result.valid).toBe(false);
    // The function checks for 'drive.google.com' before URL parsing, so this error comes first
    expect(result.error).toBe('Must be a Google Drive URL');
  });
});
