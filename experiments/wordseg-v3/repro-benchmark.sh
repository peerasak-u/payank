#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
# Do not call until after training/model selection is frozen.
node test.mjs
test -f data/train.jsonl && test -f data/dev.jsonl
REV=08fb0d91d870da6ed3acb7bf2a5f676e88697ea0
mkdir -p benchmark/data benchmark/results
BASE="https://huggingface.co/datasets/iapp/OpenThai2.0-WordSeg-Benchmark/resolve/$REV"
for f in benchmark.py score.py thaiws.py fetch_sources.py build_testsets.py checksums.json sources.json requirements.txt NOTICE results/expected.json data/tud.jsonl data/pud.jsonl data/ws160.jsonl data/vistec.jsonl; do
  curl -fLsS --retry 2 "$BASE/$f" -o "benchmark/$f" &
done
wait
# Use the existing Python environment, or install the benchmark requirements separately.
(cd benchmark && python -c 'import benchmark; benchmark.prepare()')
python - <<'PY'
import pathlib,hashlib,json
d=pathlib.Path('benchmark');w=json.loads((d/'checksums.json').read_text())
for n in ['tud','pud','ws160','vistec','bestdd','orchidndd','khm']:
 p=d/'data'/(n+'.jsonl');assert hashlib.sha256(p.read_bytes()).hexdigest()==w[p.name],p
 print(n,'verified')
PY
python audit.py
sets=(tud pud ws160 vistec bestdd orchidndd khm)
node predict.mjs "${sets[@]}"
python score.py "${sets[@]}"
