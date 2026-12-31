#!/usr/bin/env bash
set -euo pipefail
cd /tmp/payank-next/s13
PYTHONPATH=..:../torchsite THREADS=3 BATCH=512 EPOCHS=17 python -u train.py > ../s13-train.log 2>&1
cd ..
bash finish-family.sh s13 > s13-finish.log 2>&1
