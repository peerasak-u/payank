#!/usr/bin/env bash
set -euo pipefail
cd /tmp/payank-next
while [ ! -s s11/models/official-aggregate.json ] || [ ! -f s11/bench-complete ]; do sleep 15; done
if python - <<'PY'
import json,sys
sys.exit(0 if json.load(open('s11/models/official-aggregate.json'))['wordF1Unrounded']>=85 else 1)
PY
then echo 'S11 met stretch; defer fresh teacher test';exit 0;fi
cd t2-clean
node prepare.mjs > ../t2-clean-prepare.log 2>&1
PYTHONPATH=..:../torchsite THREADS=5 BATCH=512 EPOCHS=12 python -u train.py > ../t2-clean-train.log 2>&1
cd ../s12
node prepare.mjs > ../s12-prepare.log 2>&1
node train-span-prior.mjs > ../s12-span-prior.log 2>&1
cd ../t2-clean
PYTHONPATH=..:../torchsite THREADS=5 BATCH=512 python distill-targets.py > ../t2-clean-targets.log 2>&1
cd ../s12
PYTHONPATH=..:../torchsite THREADS=5 BATCH=512 EPOCHS=17 python -u train.py > ../s12-train.log 2>&1
cd ..
bash finish-family.sh s12 > s12-finish.log 2>&1
