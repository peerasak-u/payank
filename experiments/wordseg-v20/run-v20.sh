#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export PYTHONPATH="$(realpath ../../../torchsite):${PYTHONPATH:-}" THREADS=2 OMP_NUM_THREADS=2 MKL_NUM_THREADS=2 BATCH=512 EPOCHS=4
if [[ ! -f work/data/v20.ok ]]; then
 python prepare.py
 python morph-lex.py
 (cd work && node correct.mjs && node prepare.mjs)
 python reweight.py
 touch work/data/v20.ok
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
