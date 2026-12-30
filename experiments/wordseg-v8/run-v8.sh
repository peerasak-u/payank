#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export PYTHONPATH="$(realpath ../../../torchsite):${PYTHONPATH:-}" THREADS=2 OMP_NUM_THREADS=2 MKL_NUM_THREADS=2 BATCH=512 EPOCHS=4
if [[ ! -f data/train.jsonl ]]; then python generate.py; fi
if [[ ! -f work/data/prepared.ok ]]; then python assemble.py; (cd work && node prepare.mjs && touch data/prepared.ok); fi
cd work
if [[ ! -f models/frozen.json ]]; then
 python -u train.py dilated
 [[ -f models/span.bin ]] || node span_train.mjs
 python dev_logits.py dilated
 node calibrate.mjs dilated
 node test.mjs dilated
 node freeze-v6.mjs
fi
if [[ "${TRAIN_ONLY:-1}" == "0" && ! -f models/results-benchmark.json ]]; then bash benchmark-v6.sh; fi
