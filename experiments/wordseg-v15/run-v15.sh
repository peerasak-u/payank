#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export PYTHONPATH="$(realpath ../../../torchsite):${PYTHONPATH:-}" THREADS=2 OMP_NUM_THREADS=2 MKL_NUM_THREADS=2 BATCH=512
[[ -f work/data/prepared-v15.ok ]] || { python prepare.py; touch work/data/prepared-v15.ok; }
cd work
python ../mix.py
python dev-logits-q4.py v8-stem v8-blocks v9cascade-stem v9cascade-blocks
node --input-type=module <<'JS'
import fs from 'node:fs';import {createModel} from './runtime.mjs';for(const id of ['v8-stem','v8-blocks','v9cascade-stem','v9cascade-blocks']){const cfg=JSON.parse(fs.readFileSync('models/'+id+'.json')),m=createModel(cfg,fs.readFileSync('models/'+id+'.bin')),p=JSON.parse(fs.readFileSync('models/'+id+'-parity.json'));let max=0;for(const r of p){const z=m.logitsFromFeatures(Uint16Array.from(r.features.flat()),r.features.length);for(let i=0;i<z.length;i++)max=Math.max(max,Math.abs(z[i]-r.logits[i]))}console.log('parity',id,max);if(max>0.0002)throw Error('parity '+id)}
JS
# Calibration/freeze are separate scripts.
