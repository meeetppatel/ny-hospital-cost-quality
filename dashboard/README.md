# Interactive dashboard

Published at **https://meeetppatel.github.io/ny-hospital-cost-quality/** (GitHub Pages, served from `docs/`).

One screen: slicers for region, minimum discharges and condition; four KPI cards;
a readmissions-by-rating bar chart and a payment-vs-readmissions scatter that
cross-filter each other; and a sortable hospital table. Every number is computed
in the browser from the weekly export (`tableau/hospital_cost_quality.csv`), which
the page fetches from GitHub on load. A saved copy is embedded as a fallback.

## Rebuild the page

```bash
python dashboard/build_dashboard.py tableau/hospital_cost_quality.csv \
    dashboard/template.html docs/index.html "Dec 28, 2026 refresh"
```

## Test it

The tests drive every slicer and cross-filter combination in a simulated browser
and compare the page's numbers with an independent pandas/scipy calculation.

```bash
npm install jsdom
python dashboard/make_expected.py tableau/hospital_cost_quality.csv /tmp/expected.json
node dashboard/test_dashboard.js docs/index.html /tmp/expected.json \
    tableau/hospital_cost_quality.csv tableau/hospital_cost_quality.csv
```

(The last two arguments are the "live" and "stale" exports used by the data-source
tests; pass an older export as the fourth to check that the page rejects it.)
