"""
synthea_sidecar_v2.py -- Convert Synthea CSV output to v2 Patient-shaped JSON
for the Expiry Medical Reversal Engine (lib/reversals/types.ts).

SOURCE OF TRUTH NOTE
--------------------
The committed data/cohort.ts is the authoritative cohort for the demo. It was
hand-authored and engine-verified so assessCohort(patients, registry) flags all
10 reversal modules. This script is OPTIONAL: it documents how a real Synthea
integration would populate the same Patient shape, so the cohort is reproducible.

It is intentionally a compact reference, not a production ETL. The code tables
below (LOINC, SNOMED, RxNorm) are illustrative samples, not exhaustive. The key
gap Synthea cannot bridge is the 'orders' sub-object (pendingPSAScreen,
scheduledNoncardiacSurgery, betaBlockerNaive, electivePCIReferralStableCAD,
renalStentReferral, oxygenOrderInMI): those are active clinical decisions that a
production pipeline would pull from an order-entry system (Epic, Cerner) via
FHIR. Here they are seeded heuristically from the condition profile.

USAGE
-----
    java -jar synthea-with-dependencies.jar -p 200 --exporter.csv.export true
    python scripts/synthea_sidecar_v2.py --input <synthea_csv_dir> --output data/cohort_generated.json

ascvdRiskPct is left at 0 here: compute it via the computeAscvd adapter in
data/cohort.ts (tenYearASCVDRisk from lib/pce.ts) once rows are imported.
Dependencies: stdlib only (csv, json, argparse, pathlib, sys).
"""

import argparse
import csv
import json
import pathlib
import sys
from typing import Any

_GENDER = {"M": "male", "F": "female"}
_RACE = {"white": "white", "black": "african_american"}  # all others map to 'other'

# LOINC -> observation field (illustrative subset).
_OBS_LOINC = {
    "8480-6": "systolicBP", "2093-3": "totalChol", "2085-9": "hdl",
    "4548-4": "hba1c", "18900-1": "o2sat", "72166-2": "smokerCode",
}

# SNOMED condition code -> Patient.conditions field (illustrative samples; one
# representative code per field, real exports carry many synonyms per concept).
_COND_SNOMED = {
    "22298006": "priorMI", "230690007": "ischemicStroke", "413844008": "angina",
    "41339005": "revascularization", "84114007": "heartFailure", "709044004": "ckd",
    "44054006": "type2Diabetes", "53741008": "stableCAD", "239872002": "kneeOA",
    "65424008": "degenerativeMeniscalTear", "28272003": "renalArteryStenosis",
}

# RxNorm code -> Patient.medications boolean field (illustrative samples).
_MED_RXNORM = {
    "243670": "aspirin", "198466": "anticoagulantOrNsaid", "311040": "insulinOrSulfonylurea",
    "238349": "systemicHRT", "310429": "class1C", "866427": "betaBlockerChronic",
}


def _read(path: pathlib.Path) -> list[dict[str, str]]:
    with open(path, newline="", encoding="utf-8") as fh:
        return list(csv.DictReader(fh))


def _index(rows: list[dict[str, str]], key: str) -> dict[str, list[dict[str, str]]]:
    """Group active rows (no STOP date) by patient id."""
    out: dict[str, list[dict[str, str]]] = {}
    for row in rows:
        if row.get("STOP", "").strip():
            continue
        out.setdefault(row.get(key, "").strip(), []).append(row)
    return out


def build_patient(raw: dict[str, str], obs: list[dict[str, str]],
                  conds: list[dict[str, str]], meds: list[dict[str, str]], i: int) -> dict[str, Any]:
    sex = _GENDER.get(raw.get("GENDER", "M"), "male")
    age = 2026 - int(raw.get("BIRTHDATE", "1970").split("-")[0])
    cond_fields = {_COND_SNOMED[r["CODE"]] for r in conds if r.get("CODE") in _COND_SNOMED}
    med_fields = {_MED_RXNORM[r["CODE"]] for r in meds if r.get("CODE") in _MED_RXNORM}
    o = {_OBS_LOINC[r["CODE"]]: r.get("VALUE", "") for r in obs if r.get("CODE") in _OBS_LOINC}

    def num(field: str) -> float | None:
        v = o.get(field, "")
        return float(v) if v else None

    return {
        "id": raw.get("Id", f"synth{i:04d}"), "name": f"Patient {i + 1:03d}",
        "age": age, "sex": sex, "race": _RACE.get(raw.get("RACE", "").lower(), "other"),
        "conditions": {f: (f in cond_fields) for f in (
            "priorMI", "ischemicStroke", "angina", "revascularization", "heartFailure",
            "ckd", "type2Diabetes", "stableCAD", "kneeOA", "degenerativeMeniscalTear",
            "renalArteryStenosis", "hysterectomy", "menopausal", "vasomotorSymptoms")} | {
            # menopausal/vasomotorSymptoms/hysterectomy are not reliably coded; inject manually.
            "menopausal": sex == "female" and age >= 50},
        "medications": {f: (f in med_fields) for f in (
            "aspirin", "anticoagulantOrNsaid", "insulinOrSulfonylurea", "systemicHRT",
            "class1C", "betaBlockerChronic")} | {"antihypertensiveCount": 0},
        "observations": {
            "ascvdRiskPct": 0, "hba1c": num("hba1c"), "lvef": None, "o2sat": num("o2sat"),
            "systolicBP": num("systolicBP"), "totalChol": num("totalChol"), "hdl": num("hdl"),
            "smoker": "current" in o.get("smokerCode", "").lower(), "kellgrenLawrenceGrade": None},
        # Orders: heuristic seed from the condition profile (Synthea has no order model).
        "orders": {
            "pendingPSAScreen": sex == "male" and age >= 70,
            "scheduledNoncardiacSurgery": False, "betaBlockerNaive": "betaBlockerChronic" not in med_fields,
            "electivePCIReferralStableCAD": "stableCAD" in cond_fields,
            "renalStentReferral": "renalArteryStenosis" in cond_fields,
            "oxygenOrderInMI": "priorMI" in cond_fields},
    }


def main() -> None:
    ap = argparse.ArgumentParser(description="Synthea CSV -> v2 Patient JSON (lib/reversals/types.ts).")
    ap.add_argument("--input", required=True, type=pathlib.Path, help="Synthea CSV output directory")
    ap.add_argument("--output", default="data/cohort_generated.json", type=pathlib.Path)
    ap.add_argument("--limit", type=int, default=80)
    args = ap.parse_args()

    for fname in ("patients.csv", "observations.csv", "conditions.csv", "medications.csv"):
        if not (args.input / fname).exists():
            sys.exit(f"ERROR: {args.input / fname} not found")

    obs = _index(_read(args.input / "observations.csv"), "PATIENT")
    conds = _index(_read(args.input / "conditions.csv"), "PATIENT")
    meds = _index(_read(args.input / "medications.csv"), "PATIENT")
    out = [build_patient(p, obs.get(p.get("Id", ""), []), conds.get(p.get("Id", ""), []),
                         meds.get(p.get("Id", ""), []), i)
           for i, p in enumerate(_read(args.input / "patients.csv")[: args.limit])]

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(out, indent=2), encoding="utf-8")
    print(f"Wrote {len(out)} patients to {args.output}. Next: import into data/cohort.ts, "
          "compute ascvdRiskPct, verify with assessCohort.")


if __name__ == "__main__":
    main()
