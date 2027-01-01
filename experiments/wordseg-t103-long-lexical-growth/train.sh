#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")";W="$(cd ..;pwd)"
node make-train.mjs
python "$W/payank-clean-dataset-gate/manifest-v11.py" clean-train-private.jsonl clean-v11
python - <<'PY'
import json
m=json.load(open('../payank-clean-dataset-gate/clean-v11-manifest-aggregate.json'))
assert not m['rawOverlap']['blockedRows'] and not m['invariantFailures'],m
PY
node extract.mjs
pids=()
for bits in 16 18 20; do ./train clean-features-private.u32 "$bits" 8 expanded-b"$bits" >expanded-b"$bits".log & pids+=("$!"); done
for p in "${pids[@]}"; do wait "$p"; done
python package.py
node evaluate.mjs fit >fit.log
node evaluate.mjs held >held.log
