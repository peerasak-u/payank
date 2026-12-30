#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export PYTHONPATH="$(realpath ../../../torchsite):${PYTHONPATH:-}" THREADS=3 OMP_NUM_THREADS=3 MKL_NUM_THREADS=3 BATCH=512 EPOCHS=4
[[ -f work/data/v26.ok ]] || { python prepare.py; touch work/data/v26.ok; }
cd work
MODEL=dilated-morphcascade
if [[ ! -f models/frozen.json ]]; then
 python -m py_compile train.py
 python -u train.py "$MODEL"
 node span_train.mjs
 python dev_logits.py "$MODEL"
 node calibrate.mjs "$MODEL"
 node test.mjs "$MODEL"
 node freeze-v6.mjs
fi
