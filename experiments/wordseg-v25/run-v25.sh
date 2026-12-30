#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export PYTHONPATH="$(realpath ../../../torchsite):${PYTHONPATH:-}" THREADS=3 OMP_NUM_THREADS=3 MKL_NUM_THREADS=3 BATCH=512 EPOCHS=4
[[ -f work/data/v25.ok ]] || { python prepare.py; touch work/data/v25.ok; }
cp runtime-small.mjs work/
cd work
python -m py_compile train.py
python -u train.py dilated
python dev_logits.py dilated
node --input-type=module <<'JS'
import fs from 'node:fs';import {createSmall} from './runtime-small.mjs';const id='dilated',cfg=JSON.parse(fs.readFileSync('models/'+id+'.json')),m=createSmall(cfg,fs.readFileSync('models/'+id+'.bin')),p=JSON.parse(fs.readFileSync('models/'+id+'-parity.json'));let max=0;for(const r of p){const z=m.logitsFromFeatures(Uint16Array.from(r.features.flat()),r.features.length);for(let i=0;i<z.length;i++)max=Math.max(max,Math.abs(z[i]-r.logits[i]))}console.log('small parity',max,cfg.bytes);if(max>0.0002)throw Error('small parity')
JS
