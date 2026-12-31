#!/usr/bin/env bash
set -euo pipefail
cd /tmp/payank-next
while [ ! -s s3/models/done.json ]; do sleep 20; done
cd s5
node prepare.mjs > ../s5-prepare.log 2>&1
node train-span-prior.mjs > ../s5-span-prior.log 2>&1
PYTHONPATH=..:../torchsite THREADS=4 BATCH=512 EPOCHS=8 python -u train.py > ../s5-train.log 2>&1
cd ..
bash finish-family.sh s5 > s5-finish.log 2>&1
