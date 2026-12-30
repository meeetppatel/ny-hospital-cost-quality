# Analysis Findings — NY Hospital Cost & Quality

**Author:** Meet Patel · **Data version:** November 2026 CMS refresh (via the weekly
automated pipeline). Figures update as CMS republishes; see note at the end.
**Analytic set:** 90 NY hospitals (>=500 reported Medicare discharges AND the 3 core
readmission measures present), filtered from 125 NY hospitals with Medicare cost data.
Reliability filter excludes 35 low-volume / incomplete-quality hospitals.

## Headline finding

**Patient experience is a much stronger signal of clinical quality than spending.**

Across 90 NY hospitals, HCAHPS patient-satisfaction star rating predicts 30-day
excess readmission performance at **r = -0.40 (p < 0.001)** — hospitals patients
rate highest readmit measurably fewer patients. Medicare per-discharge payment is a
weak signal: statewide it shows almost no link (r = -0.06, not significant), and
compared within each region it shows a weak one (**r = -0.20, p = 0.06**) — hospitals
paid more than their region's typical readmit slightly fewer patients. Ratings track
readmissions about twice as strongly.

## Robustness — the satisfaction→outcomes link holds where there is variance to detect it

Broken out by region, the negative correlation is strong and significant in the
two higher-variance regions, and flat upstate:

| Region | r (star vs readmission) | p | n |
|---|---|---|---|
| All NY | -0.40 | <0.001 | 90 |
| NYC | -0.61 | 0.001 | 25 |
| Downstate suburbs | -0.51 | 0.005 | 29 |
| Upstate | -0.05 | 0.76 (ns) | 36 |

Significant and negative in NYC and the downstate suburbs. Upstate the association
is essentially flat (r = -0.05, not significant): upstate hospitals cluster tightly
on both satisfaction and readmissions, so there is little variance left to detect a
relationship. The link is not a pure geography artifact — it reproduces independently
in the two regions that have spread — but it is reported honestly that upstate does
not show it. (At earlier refreshes upstate was weakly directional at r = -0.29; it
has since flattened, which is the kind of drift a live pipeline exposes.)

**Correction (Dec 2026):** the region rule assigned region by ZIP prefix and was
missing prefix 110 (western Nassau), so North Shore University Hospital (Manhasset)
and Long Island Jewish Medical Center (New Hyde Park) were labelled Upstate. Both
are now Downstate suburbs. This moved the suburbs from n=27, r=-0.50 to n=29,
r=-0.51 and upstate from n=38, r=-0.07 to n=36, r=-0.05. The statewide headline is
unaffected. Logged in docs/data_quality_findings.md.

## Cost vs quality: a weak link that geography hides

Raw cost vs readmissions is near-zero statewide (r = -0.06, ns), and within any
single region it is not significant (NYC r=-0.36 p=0.08; suburbs r=+0.12 ns;
upstate r=-0.27 p=0.11). But raw payment mixes regions with different wage indexes.
Pooling all hospitals after dividing each one's payment by its region's median
("payment vs. regional typical") gives **r = -0.20 (p = 0.061)**: hospitals paid more
than their regional peers readmit slightly fewer patients.

**Sensitivity to the 500-discharge cutoff (Dec 2026 check).** The rating link is
stable at every cutoff; the within-region payment link is weak throughout and only
misses significance at the default:

| Min. discharges | n | rating r (p) | payment vs. typical r (p) |
|---|---|---|---|
| 0 | 112 | -0.36 (0.0001) | -0.21 (0.030) |
| 250 | 106 | -0.35 (0.0002) | -0.21 (0.029) |
| **500 (default)** | **90** | **-0.40 (0.0001)** | **-0.20 (0.061)** |
| 750 | 79 | -0.43 (0.0001) | -0.23 (0.046) |
| 1,000 | 68 | -0.42 (0.0004) | -0.26 (0.032) |
| 1,500 | 59 | -0.37 (0.0037) | -0.32 (0.012) |
| 2,000 | 44 | -0.42 (0.0047) | -0.38 (0.010) |

Earlier versions of this write-up said "cost does not predict quality." That holds
for raw payment, but it overstated the case: the honest reading is that price is a
weak quality signal and patient ratings are about twice as strong.

**Important confound (stated, not hidden):** raw per-discharge Medicare payment is
adjusted by CMS's geographic wage index. NYC hospitals are paid **+92% more per
discharge than upstate** ($29,531 vs $15,386 median) — largely wage index and
patient complexity, NOT efficiency. Therefore cross-region cost comparisons (and
the tempting "high-cost NYC safety-net hospitals look wasteful" read) are dominated
by geography and case mix. We do NOT claim these hospitals are inefficient; we claim
cost is a much weaker quality signal than patient ratings, which the within-region tests support.

## Method notes

- Cost = volume-weighted average of avg_total_payment across DRGs (weighted by
  discharges), so it reflects real case mix.
- Quality anchor = average excess readmission ratio across a hospital's populated
  condition measures (>1.0 worse than expected, <1.0 better).
- Suppressed CMS values (N/A, "Too Few To Report") mapped to NULL and excluded, not
  treated as zero. ~36% of raw readmission rows and ~87% of HCAHPS rows are
  structurally suppressed (see docs/data_quality_findings.md).
- Correlations via scipy.stats.pearsonr. See analysis_cost_quality.py and
  analysis_robustness.py.

## Note on data versioning (this is a live pipeline)

These figures come from a weekly automated refresh (GitHub Actions → re-ingest CMS
data → dbt build + tests → re-export). When CMS republishes source data, the exact
coefficients move: earlier snapshots showed the headline at r = -0.44, then r = -0.52,
and the November 2026 refresh puts it at r = -0.40. The **finding is stable and
directional** — satisfaction predicts quality far more strongly than cost does — even as the point
estimate updates. Deliverables cite the current value with its data date rather than
a frozen number.
