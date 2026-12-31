#!/usr/bin/env bash
set -euo pipefail
cd /tmp/payank-next
while [ ! -s s7/models/official-aggregate.json ]; do sleep 30; done
if python - <<'PY'
import json,sys
sys.exit(0 if json.load(open('s7/models/official-aggregate.json'))['wordF1Unrounded']>=85 else 1)
PY
then echo 'S7 met accuracy stretch; defer S8 pending speed verification';exit 0;fi
cd s8
PYTHONPATH=..:../torchsite THREADS=5 BATCH=512 EPOCHS=8 python -u train.py > ../s8-train.log 2>&1
cd ..
bash finish-family.sh s8 > s8-finish.log 2>&1
