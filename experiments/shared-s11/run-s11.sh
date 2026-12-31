#!/usr/bin/env bash
set -euo pipefail
cd /tmp/payank-next
while [ ! -s s10/models/official-aggregate.json ] || [ ! -f s10/bench-complete ]; do sleep 15; done
if python - <<'PY'
import json,sys
sys.exit(0 if json.load(open('s10/models/official-aggregate.json'))['wordF1Unrounded']>=85 else 1)
PY
then echo 'S10 met stretch; defer matched-step run pending speed verification';exit 0;fi
cd s11
node prepare.mjs > ../s11-prepare.log 2>&1
node train-span-prior.mjs > ../s11-span-prior.log 2>&1
PYTHONPATH=..:../torchsite python quality-targets.py > ../s11-targets.log 2>&1
PYTHONPATH=..:../torchsite THREADS=5 BATCH=512 EPOCHS=17 python -u train.py > ../s11-train.log 2>&1
cd ..
bash finish-family.sh s11 > s11-finish.log 2>&1
