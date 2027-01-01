#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
while read -r v H; do ./teacher "$v-features-private.u32" "$H" 8 "$v" 1 2199023255551 >"$v-teacher.log" &
 while [ "$(jobs -pr|wc -l)" -ge 2 ]; do wait -n;done
done < <(python - <<'PY'
import json
for k,c in json.load(open('feature-config.json'))['arms'].items():print(k,c['H'])
PY
)
wait
python teacher-package.py
node evaluate.mjs teacher >teacher-fit.log
