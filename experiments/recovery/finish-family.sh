#!/usr/bin/env bash
set -euo pipefail
cd /tmp/payank-next
EXP="$1"
while [ ! -s "$EXP/models/done.json" ]; do sleep 20; done
cd "$EXP"
python - <<'PY'
from pathlib import Path
import json,hashlib
sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
d=json.load(open('models/done.json'));i=json.load(open('models/checkpoint-info.json'));c=json.load(open('models/s3.json'));assert d['fingerprint']==i['fingerprint'] and d['epoch']==d['fingerprint']['epochs'] and d['checkpointSha']==i['sha256'];assert d['bestWeightsSha']==sha('models/best.pt') and d['best_epoch']==c['epoch'] and c['sha256']==sha('models/s3.bin');assert d['fingerprint']['data']['train.jsonl']==sha('data/train.jsonl') and d['fingerprint']['data']['dev.jsonl']==sha('data/dev.jsonl');print('Verified complete run fingerprint and selected weight identity',d['epoch'],d['best_epoch'])
PY
node dev-select-prior.mjs > "../${EXP}-dev-select.log" 2>&1
node parity-dev.mjs >> "../${EXP}-dev-select.log" 2>&1
mkdir -p package
cp runtime.mjs node-loader.mjs features.mjs syllable-features.mjs kernels.mjs kernels.wasm rules.mjs span-prior.mjs models/s3.bin models/s3.json package/
cp -r payank lex package/
node --input-type=module - <<'JS'
import fs from 'node:fs';const v=JSON.parse(fs.readFileSync('models/dev-selection-prior.json')).selected;fs.writeFileSync('package/config.json',JSON.stringify(v));if(v.priorWeight)fs.copyFileSync('models/span-prior.bin','package/span-prior.bin');
JS
# Zero-weight auxiliary head removal is an engineering-only exact transform; run full independent-token parity before freeze.
if node -e 'if(JSON.parse(require("fs").readFileSync("package/config.json")).spanWeight!==0)process.exit(1)'; then
 cp -a package package-unpruned
 if node ../prune-unused-length.mjs package && node ../package-parity.mjs package-unpruned package data/dev.jsonl; then
  rm -rf package-unpruned
 else
  rm -rf package; mv package-unpruned package; echo 'Pruning not eligible; retained full package'
 fi
fi
python - "$EXP" <<'PY'
import pathlib,json,hashlib,sys
p=pathlib.Path('package');h=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();files={str(f.relative_to(p)):h(f) for f in sorted(p.rglob('*')) if f.is_file()};raw=sum((p/f).stat().st_size for f in files);assert raw<=1440000,raw
v=json.load(open('models/dev-selection-prior.json'))['selected'];fr={'id':sys.argv[1]+'-contextual-syllable-offset','selection':'best fixed 525-vector independent full-text dev grid, including optional independently learned span prior; fused DP exact independent-dev parity','rawBytes':raw,'files':files,'trainSha256':h(pathlib.Path('data/train.jsonl')),'devSha256':h(pathlib.Path('data/dev.jsonl')),'completedRunSha':h(pathlib.Path('models/done.json')),'dev':v};pathlib.Path('models/frozen.json').write_text(json.dumps(fr,indent=2));print('FROZEN RAW',raw,'DEV',v)
PY
cd ..
# Fetch pinned official benchmark only after an independently frozen candidate exists.
( flock -x 9; if [ ! -f verification/benchmark/prepare.ok ]; then bash fetch-benchmark.sh > fetch-benchmark.log 2>&1; touch verification/benchmark/prepare.ok; fi ) 9>/tmp/payank-bench.lock
(cd "$EXP"; BENCHMARK_DIR=/tmp/payank-next/verification/benchmark python audit.py) > "${EXP}-audit.log" 2>&1
node run-family.mjs "$EXP" 4 > "${EXP}-official.log" 2>&1
python aggregate-family.py "$EXP" >> "${EXP}-official.log" 2>&1
