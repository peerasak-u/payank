#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export PYTHONPATH="$(realpath ../../../torchsite):${PYTHONPATH:-}" THREADS=2 OMP_NUM_THREADS=2 MKL_NUM_THREADS=2 BATCH=512
[[ -f work/data/v19.ok ]] || { python prepare.py; touch work/data/v19.ok; }
cp calibrate.mjs freeze.mjs work/
cd work
python quantize-q4.py v16
python dev-logits-q4.py v16-q4
node --input-type=module <<'JS'
import fs from 'node:fs';import {createModel} from './runtime.mjs';const id='v16-q4',cfg=JSON.parse(fs.readFileSync('models/'+id+'.json')),m=createModel(cfg,fs.readFileSync('models/'+id+'.bin')),p=JSON.parse(fs.readFileSync('models/'+id+'-parity.json'));let max=0;for(const r of p){const z=m.logitsFromFeatures(Uint16Array.from(r.features.flat()),r.features.length);for(let i=0;i<z.length;i++)max=Math.max(max,Math.abs(z[i]-r.logits[i]))}console.log('parity',id,max);if(max>0.0002)throw Error('parity '+id)
JS
node calibrate.mjs
node freeze.mjs
