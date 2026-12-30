#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export PYTHONPATH="$(realpath ../../../torchsite):${PYTHONPATH:-}"
export THREADS=2 OMP_NUM_THREADS=2 MKL_NUM_THREADS=2 BATCH=512 EPOCHS=4
modes=(dilated dilated-joint wide joint cascade)
mkdir -p models
if [[ ! -f models/frozen.json ]]; then
  [[ -f models/span.bin ]] || node span_train.mjs
  [[ -f hybrid-v3/config.json ]] || python hybrid-v3/quantize.py
  python -u train.py "${modes[@]}"
  python -u dev_logits.py "${modes[@]}"
  node calibrate.mjs "${modes[@]}"
  node hybrid_dev.mjs "${modes[@]}"
  if [[ -f lex/words.bloom ]]; then node hybrid_lex_dev.mjs; fi
  for mode in "${modes[@]}"; do node test.mjs "$mode"; done
  node freeze.mjs
fi
if [[ "${TRAIN_ONLY:-0}" != "1" && ! -f models/results-benchmark.json ]]; then
  bash repro-benchmark.sh
fi
