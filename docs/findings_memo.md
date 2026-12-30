# Where cost and quality diverge across New York hospitals

**To:** Health-plan network strategy
**From:** Meet Patel
**Date:** November 23, 2026
**Data:** CMS Hospital Compare + Medicare inpatient payment (November 2026 refresh)

*Snapshot note: figures below are from the November 2026 refresh (satisfaction r = −0.40, p < 0.001; payment r = −0.20 within region, −0.06 raw). The pipeline refreshes weekly and the exact coefficients drift, but the conclusion — satisfaction is a much stronger quality signal than price — is unchanged.*

---

**Bottom line:** When choosing or steering patients toward hospitals, **patient
experience is a usable signal of clinical quality — and a much stronger one than
price.** Across 90 New York hospitals, hospitals patients rate highly readmit
measurably fewer patients. Paying more buys at most a slightly lower readmission
rate, and that only shows up once hospitals are compared within the same region.

## The question

Health plans and systems want to send patients to hospitals that deliver good
outcomes without overpaying. That requires knowing whether the things we can
easily see — what a hospital charges, how patients rate it — actually track the
thing we care about: clinical quality. This analysis tests which signal, if any,
predicts 30-day readmission performance across NY hospitals.

## What we did

We combined three federal datasets — hospital quality (readmissions,
patient-satisfaction surveys), Medicare inpatient payments, and hospital-published
prices — into one hospital-level view, then measured how cost and satisfaction each
relate to risk-adjusted 30-day readmissions. The analysis covers the **90 NY
hospitals** with enough Medicare volume (≥500 discharges) and complete core
readmission measures to compare reliably.

## The finding

- **Patient satisfaction predicts quality.** A hospital's patient-satisfaction
  star rating correlates with its readmission performance at **r = −0.40
  (p < 0.001)** — higher satisfaction, fewer readmissions. The relationship
  reproduces independently and significantly in NYC (r = −0.61) and the downstate
  suburbs (r = −0.51); upstate it is flat, where hospitals cluster too tightly to
  show a relationship — so the signal is not a pure artifact of geography.
- **Price is a weak signal at best.** Statewide, Medicare payment per discharge
  shows almost no relationship with readmissions (r = −0.06), but that is partly the
  wage index: NYC hospitals are paid more for the same care. Comparing each hospital
  with its own region's typical payment, hospitals paid more readmit slightly fewer
  patients (r = −0.20; p = 0.06 at the 500-discharge cutoff, significant at most
  other cutoffs) — about half the strength of the rating link.

In short: a hospital's patient reviews carry real information about its clinical
quality; its price tag carries much less.

## Recommendation

Use **patient-experience scores as a quality screen** when building networks or
steering patients — they are public, cheap to obtain, and genuinely predictive.
Do **not** treat higher per-stay cost as a reliable proxy for better care. Compared
within their own region (so the wage index doesn't drive it), the 16 hospitals below
the regional medians on both payment and readmissions are paid about 14% less than
typical, while the 18 above both are paid about 24% more — a 44% payment gap for
worse outcomes.

## Limitations (read before acting)

- **Price ≠ efficiency across regions.** Medicare pays NYC hospitals **~92% more
  per discharge than upstate** ($29,531 vs $15,386 median) largely because of the
  federal *geographic wage index*, not inefficiency. Cross-region cost comparisons
  reflect labor costs and patient complexity as much as care. The high-cost /
  worse-outcome cluster is concentrated in NYC safety-net hospitals serving sicker,
  more complex populations — this is **not** evidence those hospitals are wasteful.
- **Correlation, not causation.** Satisfaction predicting readmissions does not
  prove that improving satisfaction reduces them; both may reflect underlying care
  quality.
- **Scope.** 90 hospitals with sufficient Medicare volume; excludes low-volume
  facilities whose figures are statistically thin. Figures reflect the November 2026
  CMS refresh and update as CMS republishes.
