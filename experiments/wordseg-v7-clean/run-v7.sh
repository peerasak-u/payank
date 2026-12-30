#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export PYTHONPATH="$(realpath ../../../torchsite):${PYTHONPATH:-}"
if [[ ! -f work/data/prepared.ok ]]; then python prepare.py; fi
cd work
if [[ ! -f models/frozen.json ]]; then
 [[ -f models/context.bin ]] || node train-context.mjs
 node dev-context.mjs
 node freeze-v7.mjs
fi
if [[ "${TRAIN_ONLY:-1}" == "0" && ! -f models/results-benchmark.json ]]; then
 bash benchmark-v6.sh
fi
