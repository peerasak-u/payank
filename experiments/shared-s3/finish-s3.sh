#!/usr/bin/env bash
set -euo pipefail
cd /tmp/payank-next
while ! grep -q '^FINISHED' s3-train.log; do sleep 20; done
cd s3
if grep -q "PASS train exact full span parity" ../grammar-fast-train.log; then cp ../grammar-fast/dist/phonology.js payank/dist/phonology.js; echo "Using independently verified exact grammar dispatch"; fi
node dev-select-prior.mjs > ../s3-dev-select.log 2>&1
node parity-dev.mjs >> ../s3-dev-select.log 2>&1
mkdir -p package
cp runtime.mjs node-loader.mjs features.mjs syllable-features.mjs kernels.mjs kernels.wasm rules.mjs span-prior.mjs models/s3.bin models/s3.json package/
cp -r payank lex package/
node --input-type=module - <<'JS'
import fs from 'node:fs';const v=JSON.parse(fs.readFileSync('models/dev-selection-prior.json')).selected;fs.writeFileSync('package/config.json',JSON.stringify(v));if(v.priorWeight)fs.copyFileSync('models/span-prior.bin','package/span-prior.bin');
JS
python - <<'PY'
import pathlib,json,hashlib
p=pathlib.Path('package');h=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();files={str(f.relative_to(p)):h(f) for f in sorted(p.rglob('*')) if f.is_file()};raw=sum((p/f).stat().st_size for f in files);assert raw<=1440000,raw
v=json.load(open('models/dev-selection-prior.json'))['selected'];fr={'id':'s3-contextual-syllable-offset','selection':'best fixed 525-vector independent full-text dev grid, including predeclared optional independently learned span prior; fused DP exact independent-dev parity','rawBytes':raw,'files':files,'trainSha256':h(pathlib.Path('data/train.jsonl')),'devSha256':h(pathlib.Path('data/dev.jsonl')),'dev':v};pathlib.Path('models/frozen.json').write_text(json.dumps(fr,indent=2));print('FROZEN RAW',raw,'DEV',v)
PY
BENCHMARK_DIR=/tmp/payank-next/verification/benchmark python audit.py > ../s3-audit.log 2>&1
cd ..
node run-family.mjs s3 4 > s3-official.log 2>&1
python aggregate-family.py s3 >> s3-official.log 2>&1
