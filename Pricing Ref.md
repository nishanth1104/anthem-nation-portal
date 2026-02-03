# Anthem Agency — Pricing Reference (Single Source of Truth)

Last updated: 2026-01-27  
Purpose: Core tiers, usage matrix, distribution, add-ons, and calculator logic.

---

## CORE MODEL

- **MRR buys a weekly baseline**
- **Payment matrix prices variability** (length, complexity, rush, extras)
- Never discount core tiers; adjust clip volume instead
- Distribution stays linear: $10/clip/platform
- Discounts only for 3-month prepay (5–10%), never month-to-month

---

## CORE MONTHLY TIERS (WEEKLY CADENCE)

### 1) Song — $500/mo

**Includes**
- 7 clips/week (≈28 clips/mo)
- Best Moments (regular clips)
- Burned-in subtitles
- Google Drive ingestion (link or upload-to-Drive)
- 1 batch revision per week
- Standard turnaround (7 days)
- Up to 30 min source footage/week included

**Overage**
- $25 per extra clip
- Source minutes overage: see Source Length Matrix

**Setup**
- $250 one-time (portal profile, Drive structure, preferences, workflow kickoff)

---

### 2) Tune — $1,300/mo (default close)

**Includes**
- 10 clips/week (≈40 clips/mo)
- Best Moments clips
- Subtitles + basic caption text
- 1 highlight montage / month (15–45s)
- 1 long-form cleanup / month (up to 20 min)
- 1 batch revision per week
- Standard turnaround (7 days)
- Up to 30 min source footage/week included

**Overage**
- $22 per extra clip
- Extra long-form: $150 per additional 20 minutes edited
- Source minutes overage: see Source Length Matrix

**Setup**
- $500 one-time (Tune/Anthem)

---

### 3) Anthem — $2,500/mo (profit tier)

**Includes**
- 20 clips/week (≈80 clips/mo)
- Best Moments clips
- 2 highlight montages / month
- 2 long-form cleanups / month (up to 30 min each)
- Priority turnaround lane (within standard SLA)
- 1 batch revision per week
- Standard turnaround (7 days)
- Up to 60 min source footage/week included

**Overage**
- $18 per extra clip
- Extra long-form: $200 per additional 30 minutes edited
- Source minutes overage: see Source Length Matrix

**Setup**
- $500 one-time (Tune/Anthem)

---

## SOURCE VIDEO LENGTH MATRIX (PER WEEK)

**Included**
- Song / Tune: 30 min per week
- Anthem: 60 min per week

**Overage fees (per additional source minute, billed weekly)**
- Minutes 31–60: $2 per minute
- Minutes 61–120: $1.50 per minute
- Minutes 121+: $1 per minute

**Example**
- 90-min podcast on Song: included 30 min → 60 min overage × $2 = $120 that week

---

## TURNAROUND TIME POLICY

### Standard (included)
- Up to **7 days per ingested video**
- Applies to: long-form cleanup, clip extraction, highlight montages
- Clock starts when video is fully ingested and notes (if any) are submitted

### Fast-track (paid)
- **24-hour clip turnaround:** $50 per clip
- **48-hour (optional):** $25 per clip
- Applies to: Best Moments clips, short-form derived clips
- Does NOT apply to: long-form edits, montages >45s
- **Cap:** max 5 rush clips per client per week
- Fast-track must be flagged at submission
- Revisions do not reset the turnaround clock

### Anthem priority lane
- Queue priority within standard SLA
- Fast-track requests processed first if capacity exists
- Still pay $50/clip for guaranteed 24h delivery

---

## DISTRIBUTION ADD-ON (POSTING)

**Rate:** $10 per clip per platform (linear)

**Formula**
- Distribution cost = clips per month × platforms × $10

**Examples**
- Song (28 clips/mo) × 3 platforms × $10 = $840/mo
- Tune (40 clips/mo) × 2 platforms × $10 = $800/mo
- Anthem (80 clips/mo) × 3 platforms × $10 = $2,400/mo

**Included**
- Posting to TikTok / IG / YouTube Shorts / X
- Caption + hashtags applied
- Post log recorded (proof of work)

**Not included**
- Community management, comment replies, DMs (unless added later)

---

## EDIT COMPLEXITY MATRIX (PER CLIP)

- **Basic (included):** cut + pacing, burned-in subtitles, simple hook
- **Enhanced:** +$10/clip — pattern interrupts, light b-roll, animated captions, light SFX
- **Premium:** +$25/clip — kinetic text, multiple b-roll layers, meme/overlays, sound design

---

## REVISION POLICY

- **Included:** 1 revision round per week (batch notes)
- **Additional:** $15 per clip revision **or** $75 per revision hour
- Hard rule: “New direction” = new edit request, not a revision

---

## SEO + KEYWORDING ADD-ONS

### Short-form SEO pack
- $50 per week (hooks + captions + hashtags for that week’s clips)
- Or $5 per clip if sold per-clip

### Long-form SEO pack
- $150 per long-form video (keywords, titles, description, thumbnail text)
- Optional: Chapters / timestamps +$50 per long-form

---

## THUMBNAIL GENERATION

- **Standalone:** $25 per video (3 options) or $75/month (up to 10 thumbnails)
- If Long-form SEO Pack is sold, thumbnail text is included — don’t double-charge unless generating actual image designs

---

## ONE-TIME SETUP FEES

- **Song:** $250 one-time
- **Tune / Anthem:** $500 one-time

**Includes:** Portal profile setup, Drive folder structure, platform collection + posting preferences, workflow kickoff

---

## EASY-CLOSE OFFERS (SALES)

- **Starter:** Song $500 + distribution $600 (20 clips × 3 platforms) = **$1,100/mo**
- **Best default:** Tune $1,300 + distribution $600 (30 clips × 2 platforms) = **$1,900/mo**
- **Full machine:** Anthem $2,500 + distribution $1,800 (60 clips × 3 platforms) = **$4,300/mo**

---

## PAYMENT MATRIX CALCULATOR (INPUTS → OUTPUTS)

**Inputs**
- Tier (Song / Tune / Anthem)
- Clips this week (within included + overage)
- Platforms (distribution)
- Source minutes submitted that week
- Clip complexity (Basic / Enhanced / Premium)
- Rush (24h / 48h / none, max 5/week)
- Add-ons: captions, SEO, thumbnails
- Extra revision clips (if any)

**Outputs**
- Weekly variable total (usage-based)
- Monthly projected total = MRR + (weekly variable × 4.33)

**Implementation**
- See `src/lib/pricingUtils.ts`: `PLAN_PRICING`, `calculateSourceLengthOverage`, `distributionCost`, `RUSH_FEES`, `EDIT_COMPLEXITY_ADDON`, `computePaymentMatrix`.

---

## WHAT TO PUT ON THE WEBSITE

- “7 clips/week” “10 clips/week” “20 clips/week”
- “Delivery every week”
- “Add distribution from $10/clip/platform”
- “24-hour delivery (+$50/clip)” as optional checkbox on ingestion

---

## PAYMENTS & AUTOMATION (FUTURE)

- **Email automation:** Resend (or similar) for transactional + lifecycle (magic link, invoice, receipt, renewal).
- **Payments:** Helcim today; optional Cash App Business links for “pay now” + logging to correct `account_id` (see `payments` table and RLS in migrations).
- **Audit:** All payments stored with `account_id` so charges align to the right account.
