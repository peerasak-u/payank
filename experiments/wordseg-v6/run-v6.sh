#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
# TRAIN_ONLY=1 allows independent V6 training/dev freeze alongside V5 while
# postponing all benchmark evaluation until V5 is also frozen.
export PYTHONPATH="$(realpath ../../../torchsite):${PYTHONPATH:-}"
export THREADS=2 OMP_NUM_THREADS=2 MKL_NUM_THREADS=2 BATCH=512 EPOCHS=4
if [[ ! -f data/lexical-train.jsonl ]]; then python synthesize.py; fi
WORK=work; if [[ "${1:-}" == "widehash" ]]; then WORK=work-widehash; elif [[ "${1:-}" == "maskweak" ]]; then WORK=work-maskweak; fi
if [[ ! -f "$WORK/data/prepared.ok" ]]; then
  python assemble.py "${1:-}"
  cp freeze-v6.mjs predict-v6.mjs benchmark-v6.sh "$WORK/"
  (cd "$WORK" && node prepare.mjs && touch data/prepared.ok)
fi
cd "$WORK"
if [[ ! -f models/frozen.json ]]; then
  python -u train.py dilated
  [[ -f models/span.bin ]] || node span_train.mjs
  python dev_logits.py dilated
  node calibrate.mjs dilated
  node test.mjs dilated
  node freeze-v6.mjs
fi
if [[ "${TRAIN_ONLY:-0}" != "1" && ! -f models/results-benchmark.json ]]; then bash benchmark-v6.sh; fi
