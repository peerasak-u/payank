#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export PYTHONPATH="$(realpath ../../../torchsite):${PYTHONPATH:-}" THREADS=3 OMP_NUM_THREADS=3 MKL_NUM_THREADS=3 BATCH=512 EPOCHS=4
if [[ ! -f work/data/v30.ok ]]; then
 python prepare.py
 python generate.py
 python assemble.py
 (cd work && node prepare.mjs)
 python reweight.py
 touch work/data/v30.ok
fi
cd work
if [[ ! -f models/frozen.json ]]; then
 python -u train.py dilated
 node span_train.mjs
 python dev_logits.py dilated
 node calibrate.mjs dilated
 node test.mjs dilated
 node freeze-v6.mjs
fi
