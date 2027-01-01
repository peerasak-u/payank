#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"; X=../payank-t114-granularity-ablation/trusted-features-private.u32
python prepare.py >prepare.log
pids=()
while read -r variant mask;do
 (for mode in teacher mix;do
 ./coordinate "$X" "$variant-$mode-private.f32" "$variant-start-original.bin" "$variant-start.bin" 2 .1 "$variant-$mode" 18 "$mask" >>"$variant-student.log"
 done)& pids+=("$!")
done < <(python - <<'PY'
import json
for k,v in json.load(open('feature-config.json'))['groups'].items():print(k,sum(1<<i for i in range(41) if i not in v))
PY
)
for p in "${pids[@]}";do wait "$p";done
python package.py
node evaluate.mjs student >fit.log
