#!/usr/bin/env bash
set -euo pipefail
cd /tmp/payank-next
# Do not compete with S4/S5 model training. Same independent data and T1 target; no use of any official evaluation for training or selection.
while [ ! -s s4/models/done.json ] || [ ! -s s5/models/done.json ]; do sleep 30; done
cd s6
node prepare.mjs > ../s6-prepare.log 2>&1
ln -f ../s4/models/teacher-train-logits.f16 models/teacher-train-logits.f16
cp ../s4/models/teacher-train-logits.json models/
PYTHONPATH=..:../torchsite THREADS=5 BATCH=512 EPOCHS=8 python -u train.py > ../s6-train.log 2>&1
cd ..
bash finish-family.sh s6 > s6-finish.log 2>&1
