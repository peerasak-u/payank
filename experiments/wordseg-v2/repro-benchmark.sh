#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
node test.mjs
# Recreate only independent data for the overlap audit and original diagnostic.
# The training script is NOT run by this evaluation script.
(cd ../wordseg/experiment && python generate.py)
cp ../wordseg/experiment/train.jsonl data/train-v1.jsonl
cp ../wordseg/experiment/dev.jsonl data/dev-v1.jsonl
python create_data.py
python fetch_wiki.py
# Verify exact independently sourced data. (The pseudo-label file is not needed
# for evaluation; the threshold and weights were already frozen.)
python - <<'PY'
import json,hashlib,pathlib
m=json.loads(pathlib.Path('models/frozen.json').read_text())
for p,h in m['trainFiles'].items():
 if p.endswith('wiki-pseudo.jsonl'):continue
 assert hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()==h,p
print('verified original training/dev artifacts for overlap audit')
PY
node evaluate.mjs
REV=08fb0d91d870da6ed3acb7bf2a5f676e88697ea0
mkdir -p benchmark/data benchmark/results
BASE="https://huggingface.co/datasets/iapp/OpenThai2.0-WordSeg-Benchmark/resolve/$REV"
for f in benchmark.py score.py thaiws.py fetch_sources.py build_testsets.py checksums.json sources.json requirements.txt NOTICE results/expected.json data/tud.jsonl data/pud.jsonl data/ws160.jsonl data/vistec.jsonl; do
  curl -fLsS "$BASE/$f" -o "benchmark/$f"
done
python -m venv .venv
.venv/bin/pip install -r benchmark/requirements.txt
(cd benchmark && ../.venv/bin/python -c 'import benchmark; benchmark.prepare()')
export BENCHMARK_DIR="$(pwd)/benchmark"
sets=(tud pud ws160 vistec bestdd orchidndd khm)
python - <<'PY'
import json,hashlib,pathlib,os
d=pathlib.Path(os.environ['BENCHMARK_DIR']);want=json.loads((d/'checksums.json').read_text())
for n in ['tud','pud','ws160','vistec','bestdd','orchidndd','khm']:
 p=d/'data'/(n+'.jsonl')
 assert hashlib.sha256(p.read_bytes()).hexdigest()==want[p.name],p
PY
node predict.mjs "${sets[@]}"
.venv/bin/python score.py "${sets[@]}"
