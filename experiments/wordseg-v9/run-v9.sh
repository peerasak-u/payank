#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
MODE="${1:-joint}"; [[ "$MODE" == "joint" || "$MODE" == "cascade" ]]
MODEL=dilated-joint; [[ "$MODE" != "cascade" ]] || MODEL=dilated-morphcascade
WORK=work-$MODE
export PYTHONPATH="$(realpath ../../../torchsite):${PYTHONPATH:-}" THREADS=2 OMP_NUM_THREADS=2 MKL_NUM_THREADS=2 BATCH=512 EPOCHS=4
if [[ ! -f "$WORK/data/prepared.ok" ]]; then
 python assemble.py "$MODE"
 (cd "$WORK" && python -m py_compile train.py && node --check runtime.mjs && node prepare.mjs && touch data/prepared.ok)
fi
cd "$WORK"
if [[ ! -f models/frozen.json ]]; then
 python -u train.py "$MODEL"
 [[ -f models/span.bin ]] || node span_train.mjs
 python dev_logits.py "$MODEL"
 node calibrate.mjs "$MODEL"
 node test.mjs "$MODEL"
 node freeze-v6.mjs
fi
if [[ "${TRAIN_ONLY:-1}" == "0" && ! -f models/results-benchmark.json ]]; then bash benchmark-v6.sh; fi
