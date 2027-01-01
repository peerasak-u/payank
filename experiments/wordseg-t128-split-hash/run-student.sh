#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
python prepare.py >prepare.log
while read -r v H; do
 (for mode in teacher mix; do
 ./coordinate "$v-features-private.u32" "$v-$mode-private.f32" "$v-start-original.bin" "$v-start.bin" 2 .1 "$v-$mode" "$H" 2199023255551 >>"$v-student.log"
 done)&
 while [ "$(jobs -pr|wc -l)" -ge 2 ]; do wait -n;done
done < <(python - <<'PY'
import json
for k,c in json.load(open('feature-config.json'))['arms'].items():print(k,c['H'])
PY
)
wait
python package.py
node evaluate.mjs student >fit.log
python pack.py
node verify-pack.mjs >pack.log
python trim.py
