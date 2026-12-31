#!/usr/bin/env bash
set -euo pipefail
cd /tmp/payank-next
# Predeclared independent candidate. Check official aggregate only for user's success/stop condition, never training inputs or selection.
while [ ! -s s6/models/official-aggregate.json ]; do sleep 30; done
if python - <<'PY'
import json,sys
sys.exit(0 if json.load(open('s6/models/official-aggregate.json'))['wordF1Unrounded']>=85 else 1)
PY
then echo 'S6 met accuracy stretch; defer S7 pending isolated speed verification';exit 0;fi
cd s7
node prepare.mjs > ../s7-prepare.log 2>&1
PYTHONPATH=..:../torchsite python char-targets.py > ../s7-targets.log 2>&1
PYTHONPATH=..:../torchsite THREADS=5 BATCH=512 EPOCHS=8 python -u train.py > ../s7-train.log 2>&1
cd ..
bash finish-family.sh s7 > s7-finish.log 2>&1
