"""
synthea_sidecar.py — Utility for regenerating synthetic patient demographics
from MITRE Synthea CSV output into a Patient-shaped JSON array.

PURPOSE
-------
This script documents the workflow for producing the preset patient list in
data/patients.ts from raw Synthea-generated CSV files. It emits a JSON array
whose objects match the Patient interface defined in lib/types.ts — EXCLUDING
the 10-year ASCVD risk percentage, which is computed at request time in
lib/pce.ts (tenYearASCVDRisk) and should never be stored.

USAGE
-----
1. Run Synthea to generate synthetic patient CSVs:
     java -jar synthea-with-dependencies.jar -p 100 --exporter.csv.export true

2. Point this script at the Synthea output directory:
     python scripts/synthea_sidecar.py --input /path/to/synthea/output/csv

3. The script writes data/patients_generated.json. Copy desired rows into
   data/patients.ts and tune the clinical fields (systolicBP, totalCholesterol,
   hdl) so tenYearASCVDRisk lands in the desired bands as documented in
   data/patients.ts.

DEPENDENCIES
------------
stdlib only (csv, json, argparse, pathlib). Optionally:
  import pandas as pd  # faster CSV parsing for large cohorts; drop-in replacement
  # df = pd.read_csv(patients_path)

NOTE: This script does NOT run in CI. It is a local utility for maintainers
regenerating the preset demographics when Synthea datasets are refreshed.
"""

import argparse
import csv
import json
import pathlib
import sys
from typing import Any


# Mapping from Synthea GENDER column to lib/types.ts Sex type
_GENDER_MAP: dict[str, str] = {"M": "male", "F": "female"}

# Mapping from Synthea RACE column to lib/types.ts Race type.
# Synthea values: white, black, asian, native, other, hawaiian
_RACE_MAP: dict[str, str] = {
    "white":    "white",
    "black":    "african_american",
    "asian":    "other",
    "native":   "other",
    "other":    "other",
    "hawaiian": "other",
}


def _parse_bool(value: str) -> bool:
    """Coerce a Synthea CSV boolean-ish string to Python bool."""
    return value.strip().lower() in {"true", "1", "yes"}


def _age_from_birthdate(birthdate: str, reference_year: int = 2025) -> int:
    """Approximate age in years from a YYYY-MM-DD birthdate string."""
    try:
        birth_year = int(birthdate.split("-")[0])
        return reference_year - birth_year
    except (ValueError, IndexError):
        return 0


def load_patients_csv(path: pathlib.Path) -> list[dict[str, str]]:
    """Read Synthea patients.csv and return a list of raw row dicts."""
    with open(path, newline="", encoding="utf-8") as fh:
        reader = csv.DictReader(fh)
        return list(reader)


def load_observations_csv(path: pathlib.Path) -> dict[str, dict[str, str]]:
    """
    Read Synthea observations.csv and return a dict keyed by PATIENT id.
    Each value holds the most recent measurement for relevant LOINC codes:
      - 8480-6  : Systolic blood pressure
      - 2093-3  : Total cholesterol [Mass/volume] in Serum or Plasma
      - 2085-9  : HDL cholesterol [Mass/volume] in Serum or Plasma
      - 72166-2 : Tobacco smoking status
      - 44877-9 : Current smoker (boolean)
    """
    per_patient: dict[str, dict[str, str]] = {}
    loinc_to_field = {
        "8480-6":  "systolicBP",
        "2093-3":  "totalCholesterol",
        "2085-9":  "hdl",
        "72166-2": "smokerCode",
    }

    with open(path, newline="", encoding="utf-8") as fh:
        reader = csv.DictReader(fh)
        for row in reader:
            code = row.get("CODE", "").strip()
            if code not in loinc_to_field:
                continue
            pid = row.get("PATIENT", "").strip()
            field = loinc_to_field[code]
            # Keep the latest entry (rows are chronological in Synthea output)
            if pid not in per_patient:
                per_patient[pid] = {}
            per_patient[pid][field] = row.get("VALUE", "0")

    return per_patient


def load_conditions_csv(path: pathlib.Path) -> dict[str, set[str]]:
    """
    Read Synthea conditions.csv and return active SNOMED codes per patient.
    Relevant codes used here:
      - 53741008 : Coronary artery disease (ASCVD proxy)
      - 22298006 : MI
      - 230690007: Ischemic stroke
      - 44054006 : Diabetes mellitus type 2
      - 44808001 : Peptic ulcer disease (GI ulcer proxy)
    """
    per_patient: dict[str, set[str]] = {}
    with open(path, newline="", encoding="utf-8") as fh:
        reader = csv.DictReader(fh)
        for row in reader:
            pid = row.get("PATIENT", "").strip()
            code = row.get("CODE", "").strip()
            stop = row.get("STOP", "").strip()
            if stop:  # condition resolved; skip
                continue
            per_patient.setdefault(pid, set()).add(code)
    return per_patient


ASCVD_CODES = {"53741008", "22298006", "230690007", "413844008", "41339005"}
GI_ULCER_CODES = {"44808001", "13200003"}


def build_patient_json(
    raw: dict[str, str],
    obs: dict[str, str],
    conditions: set[str],
    index: int,
) -> dict[str, Any]:
    """Assemble a single Patient-shaped dict from Synthea source rows."""
    pid = raw.get("Id", f"synth{index:04d}")
    age = _age_from_birthdate(raw.get("BIRTHDATE", "1970-01-01"))
    sex = _GENDER_MAP.get(raw.get("GENDER", "M"), "male")
    race = _RACE_MAP.get(raw.get("RACE", "other").lower(), "other")

    # Clinical measurements — fall back to plausible defaults if missing
    systolic_bp = int(float(obs.get("systolicBP", "120")))
    total_chol  = int(float(obs.get("totalCholesterol", "180")))
    hdl         = int(float(obs.get("hdl", "50")))

    # Smoking: Synthea LOINC 72166-2 value "Never smoker" / "Current every day smoker" etc.
    smoker_code = obs.get("smokerCode", "").lower()
    smoker = "current" in smoker_code or "every day" in smoker_code or "some day" in smoker_code

    prior_ascvd = bool(conditions & ASCVD_CODES)
    gi_ulcer    = bool(conditions & GI_ULCER_CODES)
    diabetes    = "44054006" in conditions or "73211009" in conditions

    return {
        "id":   pid,
        "name": f"Patient {chr(ord('A') + index % 26)}",
        "age":  age,
        "sex":  sex,
        "race": race,
        "systolicBP":          systolic_bp,
        "treatedHypertension": False,   # Synthea med lists needed for full inference
        "totalCholesterol":    total_chol,
        "hdl":                 hdl,
        "smoker":              smoker,
        "diabetes":            diabetes,
        "history": {
            "priorASCVD":            prior_ascvd,
            "giUlcer":               gi_ulcer,
            "anticoagulantOrNsaid":  False,   # requires medications.csv parsing
            "thrombocytopenia":      False,   # requires conditions.csv extension
        },
        "onAspirin": False,  # requires medications.csv parsing
        # NOTE: riskPct is intentionally omitted — computed by tenYearASCVDRisk in lib/pce.ts
    }


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Convert Synthea CSV output to Patient-shaped JSON for data/patients.ts"
    )
    parser.add_argument(
        "--input", required=True, type=pathlib.Path,
        help="Path to Synthea CSV output directory (must contain patients.csv, "
             "observations.csv, conditions.csv)"
    )
    parser.add_argument(
        "--output", default="data/patients_generated.json", type=pathlib.Path,
        help="Output JSON file path (default: data/patients_generated.json)"
    )
    parser.add_argument(
        "--limit", type=int, default=50,
        help="Maximum number of patients to emit (default: 50)"
    )
    args = parser.parse_args()

    input_dir: pathlib.Path = args.input
    for fname in ("patients.csv", "observations.csv", "conditions.csv"):
        if not (input_dir / fname).exists():
            print(f"ERROR: {input_dir / fname} not found", file=sys.stderr)
            sys.exit(1)

    print(f"Loading patients from {input_dir} ...")
    raw_patients  = load_patients_csv(input_dir / "patients.csv")
    observations  = load_observations_csv(input_dir / "observations.csv")
    all_conditions = load_conditions_csv(input_dir / "conditions.csv")

    output: list[dict[str, Any]] = []
    for i, raw in enumerate(raw_patients[: args.limit]):
        pid = raw.get("Id", "")
        obs = observations.get(pid, {})
        conds = all_conditions.get(pid, set())
        output.append(build_patient_json(raw, obs, conds, i))

    args.output.parent.mkdir(parents=True, exist_ok=True)
    with open(args.output, "w", encoding="utf-8") as fh:
        json.dump(output, fh, indent=2)

    print(f"Wrote {len(output)} patients to {args.output}")
    print("Next step: copy desired rows into data/patients.ts and tune")
    print("           systolicBP/totalCholesterol/hdl until tenYearASCVDRisk")
    print("           lands in the target bands documented in data/patients.ts.")


if __name__ == "__main__":
    main()
