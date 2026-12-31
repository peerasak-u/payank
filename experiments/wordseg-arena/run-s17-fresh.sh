#!/usr/bin/env bash
set -euo pipefail
cd /tmp/payank-next
while [ ! -s s15-winner.txt ] || [ ! -s arena-distill/fresh-dialogue/teacher-mixed-active.json ];do sleep 20;done
prev="$(cat s15-winner.txt)"
while [ ! -s "$prev/models/official-aggregate.json" ];do sleep 20;done
if [ "$(date -u +%H%M)" -ge 0915 ];then echo 'Too near deadline for S17';exit 0;fi
kind="$(python - <<'PY'
import json
try:
 f=json.load(open('arena-distill/t13-teacher/ready.json'))['fit'];print('t13' if f['macro']>=85.93 and f['micro']>=84.506 else 'mixed')
except FileNotFoundError:print('mixed')
PY
)"
if [ "$kind" = t13 ];then python arena-distill/fresh-dialogue/append_targets_t15.py t13;fi
cd s17
ln -s "../../arena-distill/fresh-dialogue/teacher-$kind-active.f16" models/teacher-train-logits.f16
cp "../arena-distill/fresh-dialogue/teacher-$kind-active.json" models/teacher-train-logits.json
node train-span-prior.mjs > ../s17-span-prior.log 2>&1
PYTHONPATH=..:../torchsite THREADS=5 BATCH=512 EPOCHS=17 python -u train.py >>../s17-train.log 2>&1
cd ..
bash freeze-family-only.sh s17 >s17-freeze.log 2>&1
python - <<'PY'
import json,pathlib
p=pathlib.Path('s17/models/frozen.json');m=json.load(open(p));q=json.load(open('arena-distill/pseudo-dialogue-active-filtered/teacher-targets.json'));m['extraPseudo']={k:q[k] for k in ['studentTrainSha','targetSha','maskSha','rows','gateCoverage','teacherMix','gate']};p.write_text(json.dumps(m,indent=2))
PY
node eval-clean-fit-held.mjs s17
(cd s17;BENCHMARK_DIR=/tmp/payank-next/verification/benchmark python audit.py)>s17-audit.log 2>&1
node run-family.mjs s17 4 >s17-official.log 2>&1
python aggregate-family.py s17 >>s17-official.log 2>&1
