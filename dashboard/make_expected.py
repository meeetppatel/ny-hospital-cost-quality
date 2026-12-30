"""Independent check values for the dashboard tests, computed with pandas + scipy.

The dashboard computes every number in the browser; the tests compare it against
these values for every region x volume cutoff x condition combination.

Usage (from the repo root):
    python dashboard/make_expected.py tableau/hospital_cost_quality.csv expected.json
"""
import json, sys
import numpy as np
import pandas as pd
from scipy import stats

src, out_path = sys.argv[1:3]
full = pd.read_csv(src, dtype={"ccn": str})
CM = {"all": "readmission_ratio", "pn": "readm_pneumonia", "hf": "readm_heart_failure", "copd": "readm_copd"}
REG = {"all": None, "nyc": "NYC", "sub": "Downstate suburbs", "up": "Upstate"}


def r(x, y):
    return float(stats.pearsonr(x, y)[0]) if len(x) >= 3 else None


out = {}
for vol in [0, 250, 500, 1000]:
    core = full[(full.has_core_readmissions == True) & (full.total_discharges >= vol) & full.readmission_ratio.notna()]
    typical = core.groupby("region").avg_payment_per_discharge.median()  # each region's typical payment
    for cond, col in CM.items():
        base = core[core[col].notna()].copy()
        base["idx"] = base.avg_payment_per_discharge / base.region.map(typical)
        base["m"] = base[col]
        base["quad"] = np.where(base.idx < 1, np.where(base.m < 1, "best", "cheapworse"),
                                np.where(base.m < 1, "paidbetter", "worst"))
        for k, lab in REG.items():
            g = base if lab is None else base[base.region == lab]
            sp = g.dropna(subset=["patient_satisfaction_star"])
            sub = g[(g.patient_satisfaction_star >= 3) & (g.quad == "best")]
            out[f"{k}|{vol}|{cond}"] = {
                "n": len(g), "med": float(g.m.median()) if len(g) else None,
                "star": r(sp.patient_satisfaction_star, sp.m), "idx": r(g.idx, g.m), "raw": r(g.avg_payment_per_discharge, g.m),
                "bars": {str(int(s)): [float(x.m.median()), len(x)] for s, x in sp.groupby("patient_satisfaction_star")},
                "quad": {q: int((g.quad == q).sum()) for q in ["best", "cheapworse", "paidbetter", "worst"]},
                "sub_n": len(sub), "sub_med": float(sub.m.median()) if len(sub) else None,
            }
json.dump(out, open(out_path, "w"))
print(f"wrote {out_path}: {len(out)} combinations")
