"""Build the published dashboard (docs/index.html) from the weekly export.

The page fetches the latest export from GitHub on load ("live-connected"); this
script embeds a saved copy of the same export so the page still works offline or
if the fetch is blocked.

Usage (from the repo root):
    python dashboard/build_dashboard.py tableau/hospital_cost_quality.csv \
        dashboard/template.html docs/index.html "Dec 28, 2026 refresh"
"""
import csv, json, sys

csv_path, template_path, out_path, saved = sys.argv[1:5]
EXTRA = ["readm_pneumonia", "readm_heart_failure", "readm_copd",
         "excess_readmissions_per_year", "n_measures_missing_discharges"]


def num(v):
    return None if v in ("", None) else float(v)


rows = []
with open(csv_path, newline="", encoding="utf-8") as f:
    reader = csv.DictReader(f)
    missing = [c for c in EXTRA if c not in reader.fieldnames]
    if missing:
        sys.exit(f"export is missing {missing}: rebuild the mart and re-run export_for_tableau.py first")
    for r in reader:
        star = num(r["patient_satisfaction_star"])
        miss = num(r["n_measures_missing_discharges"])
        rows.append([r["ccn"].zfill(6), r["hospital_name"], r["city"], r["region"],
                     int(float(r["total_discharges"])), round(float(r["avg_payment_per_discharge"]), 2),
                     num(r["readmission_ratio"]), int(star) if star is not None else None,
                     {"True": True, "False": False}.get(r["has_core_readmissions"])]
                    + [num(r[c]) for c in EXTRA[:4]] + [int(miss) if miss is not None else None])

meta = {
    "saved": saved,
    "periods": "readmissions Jul 2021 to Jun 2024, patient ratings Jan to Dec 2025, Medicare payments Jan to Dec 2024",
    "published": {"star": -0.404, "cost": -0.061, "date": "Nov 2026"},
}
snap = json.dumps({"meta": meta, "rows": rows}, separators=(",", ":"), ensure_ascii=False).replace("</", "<\\/")
html = open(template_path, encoding="utf-8").read()
assert html.count("__SNAPSHOT__") == 1
open(out_path, "w", encoding="utf-8").write(html.replace("__SNAPSHOT__", snap))
print(f"wrote {out_path}: {len(rows)} hospitals")
