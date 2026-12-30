#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export PYTHONPATH="$(realpath ../../../torchsite):${PYTHONPATH:-}" THREADS=3 OMP_NUM_THREADS=3 MKL_NUM_THREADS=3 BATCH=512 EPOCHS=4
[[ -f work/data/v23.ok ]] || { python prepare.py; touch work/data/v23.ok; }
cd work
if [[ ! -f models/frozen.json ]]; then
 python -u train.py dilated
 node span_train.mjs
 python dev_logits.py dilated
 node calibrate.mjs dilated
 node test.mjs dilated
 node freeze-v6.mjs
fi
