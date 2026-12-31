#!/usr/bin/env bash
set -euo pipefail
cd /tmp/payank-next
while [ ! -s s8/models/official-aggregate.json ]; do sleep 30; done
if python - <<'PY'
import json,sys
sys.exit(0 if json.load(open('s8/models/official-aggregate.json'))['wordF1Unrounded']>=85 else 1)
PY
then echo 'S8 reached accuracy stretch; defer quality variant pending isolated speed verification';exit 0;fi
cd s9
node prepare.mjs > ../s9-prepare.log 2>&1
node train-span-prior.mjs > ../s9-span-prior.log 2>&1
PYTHONPATH=..:../torchsite python quality-targets.py > ../s9-targets.log 2>&1
PYTHONPATH=..:../torchsite THREADS=5 BATCH=512 EPOCHS=8 python -u train.py > ../s9-train.log 2>&1
cd ..
bash finish-family.sh s9 > s9-finish.log 2>&1
