#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
# Only start after V5's planned training completes, or if the overnight worker
# deliberately pauses V5 at an epoch checkpoint to get a dev-controlled V6 contrast.
export PYTHONPATH="$(realpath ../../../torchsite):${PYTHONPATH:-}"
export THREADS=2 OMP_NUM_THREADS=2 MKL_NUM_THREADS=2 BATCH=512 EPOCHS=4
if [[ ! -f data/lexical-train.jsonl ]]; then python synthesize.py; fi
if [[ ! -f work/data/train.x.bin ]]; then
  python assemble.py
  cp freeze-v6.mjs predict-v6.mjs benchmark-v6.sh work/
  (cd work && node prepare.mjs)
fi
cd work
if [[ ! -f models/frozen.json ]]; then
  python -u train.py dilated
  [[ -f models/span.bin ]] || node span_train.mjs
  python dev_logits.py dilated
  node calibrate.mjs dilated
  node test.mjs dilated
  node freeze-v6.mjs
fi
if [[ ! -f models/results-benchmark.json ]]; then bash benchmark-v6.sh; fi
