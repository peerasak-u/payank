#!/usr/bin/env bash
set -euo pipefail
cd /tmp/payank-next
while [ ! -s arena-distill/t13-teacher/ready.json ];do sleep 15;done
if ! python - <<'PY'
import json,sys
r=json.load(open('arena-distill/t13-teacher/ready.json'));f=r['fit'];print('teacher fit quality gate',f['macro'],f['micro'])
sys.exit(0 if f['macro']>=85.93 and f['micro']>=84.506 else 1)
PY
then echo 'Teacher fit gate unmet, no S16';touch s16/gate-done;exit 0;fi
if [ "$(date -u +%H%M)" -ge 0925 ];then echo 'Too near deadline';touch s16/gate-done;exit 0;fi
cd s16
cp ../arena-distill/t13-teacher/teacher-t13-t12.json models/teacher-train-logits.json
node train-span-prior.mjs > ../s16-span-prior.log 2>&1
PYTHONPATH=..:../torchsite THREADS=5 BATCH=512 EPOCHS=17 python -u train.py >>../s16-train.log 2>&1
cd ..
bash finish-family.sh s16 >s16-finish.log 2>&1
touch s16/gate-done
