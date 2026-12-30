#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
# Fetch evaluated test sets only after the frozen manifest exists.
test -f experiment/models/frozen.json
REV=08fb0d91d870da6ed3acb7bf2a5f676e88697ea0
mkdir -p benchmark/data benchmark/results
BASE="https://huggingface.co/datasets/iapp/OpenThai2.0-WordSeg-Benchmark/resolve/$REV"
for f in benchmark.py score.py thaiws.py fetch_sources.py build_testsets.py checksums.json sources.json requirements.txt NOTICE results/expected.json data/tud.jsonl data/pud.jsonl data/ws160.jsonl data/vistec.jsonl; do
  curl -fLsS "$BASE/$f" -o "benchmark/$f"
done
python -m venv .venv
.venv/bin/pip install -r benchmark/requirements.txt
(cd benchmark && ../.venv/bin/python -c 'import benchmark; benchmark.prepare()')
python - <<'CHECK'
import hashlib,json,pathlib
p=pathlib.Path('benchmark')
want=json.loads((p/'checksums.json').read_text())
for n in ['tud','pud','ws160','vistec','bestdd','orchidndd','khm']:
 f=p/'data'/(n+'.jsonl')
 assert hashlib.sha256(f.read_bytes()).hexdigest()==want[f.name],f
 print(n,'verified')
CHECK
(cd experiment && python generate.py && python overlap.py tud pud ws160 vistec bestdd orchidndd khm && node predict.mjs tud pud ws160 vistec bestdd orchidndd khm && ../.venv/bin/python score_results.py tud pud ws160 vistec bestdd orchidndd khm)
