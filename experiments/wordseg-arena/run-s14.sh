#!/usr/bin/env bash
set -euo pipefail
cd /tmp/payank-next
while [ ! -s s13/models/official-aggregate.json ] || [ ! -f s16/gate-done ] || [ ! -s arena-distill/clean-d3/teacher-mix-t11.json ] || [ ! -f t11-data/prepare.ok ];do sleep 15;done
cd s14
cp ../arena-distill/clean-d3/teacher-mix-t11.json models/teacher-train-logits.json
node train-span-prior.mjs > ../s14-span-prior.log 2>&1
PYTHONPATH=..:../torchsite THREADS=3 BATCH=512 EPOCHS=17 python -u train.py > ../s14-train.log 2>&1
cd ..
bash finish-family.sh s14 > s14-finish.log 2>&1
