#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export PYTHONPATH="$(realpath ../../../torchsite):${PYTHONPATH:-}" THREADS=2 OMP_NUM_THREADS=2 MKL_NUM_THREADS=2 BATCH=512
[[ -f work/models/dilated-parity.json ]] || { echo "alternate small model not ready"; exit 1; }
cp ../wordseg-v11/{quantize-q4.py,dev-logits-q4.py} work/
for ext in .json .bin; do cp ../wordseg-v25/hybrid/models/small-i8"$ext" work/models/small-i8"$ext"; cp work/models/dilated"$ext" work/models/small2-i8"$ext"; done
(cd work && python quantize-q4.py small-i8 small2-i8 && python dev-logits-q4.py small-i8-q4 small2-i8-q4)
python assemble.py
cp calibrate.mjs freeze.mjs hybrid/
cd hybrid
node --input-type=module <<'JS'
import fs from 'node:fs';import {createSmall} from './runtime-small.mjs';for(const id of ['small-i8','small2-i8','small-q4','small2-q4']){const cfg=JSON.parse(fs.readFileSync('models/'+id+'.json')),m=createSmall(cfg,fs.readFileSync('models/'+id+'.bin')),p=JSON.parse(fs.readFileSync('models/'+id+'-parity.json'));let max=0;for(const r of p){const z=m.logitsFromFeatures(Uint16Array.from(r.features.flat()),r.features.length);for(let i=0;i<z.length;i++)max=Math.max(max,Math.abs(z[i]-r.logits[i]))}console.log('small parity',id,max);if(max>0.0002)throw Error('small parity '+id)}
JS
node calibrate.mjs
node freeze.mjs
