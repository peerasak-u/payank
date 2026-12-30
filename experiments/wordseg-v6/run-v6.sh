#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
# TRAIN_ONLY=1 allows independent V6 training/dev freeze alongside V5 while
# postponing all benchmark evaluation until V5 is also frozen.
export PYTHONPATH="$(realpath ../../../torchsite):${PYTHONPATH:-}"
export THREADS=2 OMP_NUM_THREADS=2 MKL_NUM_THREADS=2 BATCH=512 EPOCHS=4
if [[ ! -f data/lexical-train.jsonl ]]; then python synthesize.py; fi
MODEL=dilated; WORK=work; if [[ "${1:-}" == "widehash" ]]; then WORK=work-widehash; elif [[ "${1:-}" == "maskweak" ]]; then WORK=work-maskweak; elif [[ "${1:-}" == "hier" ]]; then WORK=work-hier; MODEL=dilated-syhier; elif [[ "${1:-}" == "bigspan" ]]; then WORK=work-bigspan; elif [[ "${1:-}" == "spanloss" ]]; then WORK=work-spanloss; fi
if [[ ! -f "$WORK/data/prepared.ok" && "$WORK" == "work-bigspan" ]]; then python prepare-bigspan.py; fi
if [[ ! -f "$WORK/data/prepared.ok" ]]; then
  python assemble.py "${1:-}"
  cp freeze-v6.mjs predict-v6.mjs benchmark-v6.sh "$WORK/"
  if [[ ! -f "$WORK/data/prepared.ok" ]]; then (cd "$WORK" && node prepare.mjs && touch data/prepared.ok); fi
fi
cd "$WORK"
if [[ ! -f models/frozen.json ]]; then
  if [[ "${1:-}" != "bigspan" ]]; then python -u train.py "$MODEL"; fi
  [[ -f models/span.bin ]] || node span_train.mjs
  if [[ "${1:-}" != "bigspan" ]]; then python dev_logits.py "$MODEL"; fi
  node calibrate.mjs "$MODEL"
  node test.mjs "$MODEL"
  node freeze-v6.mjs
fi
if [[ "${TRAIN_ONLY:-0}" != "1" && ! -f models/results-benchmark.json ]]; then
  test -f ../family-frozen.json || { echo "Freeze V6 family on fixed dev before official benchmark (python family-select.py)."; exit 1; }
  python - <<'CHECK'
import hashlib,json,pathlib
m=json.load(open('../family-frozen.json'));sha=hashlib.sha256(pathlib.Path('models/frozen.json').read_bytes()).hexdigest()
assert any(r['family']=='v6' and r['frozenSha256']==sha for r in m['candidates']),'candidate not in dev-frozen V6 family'
CHECK
  bash benchmark-v6.sh
fi
