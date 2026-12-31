#!/usr/bin/env bash
set -euo pipefail
cd /tmp/payank-next/s10
node prepare.mjs > ../s10-prepare.log 2>&1
node train-span-prior.mjs > ../s10-span-prior.log 2>&1
PYTHONPATH=..:../torchsite python quality-targets.py > ../s10-targets.log 2>&1
PYTHONPATH=..:../torchsite THREADS=5 BATCH=512 EPOCHS=8 python -u train.py > ../s10-train.log 2>&1
cd ..
bash finish-family.sh s10 > s10-finish.log 2>&1
