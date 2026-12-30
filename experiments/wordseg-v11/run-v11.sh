#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export PYTHONPATH="$(realpath ../../../torchsite):${PYTHONPATH:-}" THREADS=2 OMP_NUM_THREADS=2 MKL_NUM_THREADS=2 BATCH=512
if [[ ! -f work/data/prepared.ok ]]; then python prepare.py "${1:-}"; python patch-runtime.py work; fi
cd work
if [[ ! -f models/frozen.json ]]; then
 IDS=$(python -c 'import json;print(" ".join(json.load(open("data/component-lineage.json"))["components"]))')
 python quantize-q4.py $IDS
 QIDS=$(for i in $IDS; do echo "$i-q4"; done)
 python dev-logits-q4.py $QIDS
 # Numeric parity of int8 and groupwise q4 actual JS logits before calibration/freeze.
 node --input-type=module - $IDS $QIDS <<'JS'
import fs from 'node:fs';import {createModel} from './runtime.mjs';for(const id of process.argv.slice(2)){const cfg=JSON.parse(fs.readFileSync('models/'+id+'.json')),m=createModel(cfg,fs.readFileSync('models/'+id+'.bin')),p=JSON.parse(fs.readFileSync('models/'+id+'-parity.json'));let max=0;for(const r of p){const z=m.logitsFromFeatures(Uint16Array.from(r.features.flat()),r.features.length);for(let i=0;i<z.length;i++)max=Math.max(max,Math.abs(z[i]-r.logits[i]))}console.log('parity',id,max);if(max>0.0002)throw Error('parity '+id)}
JS
 node calibrate-hybrid.mjs $IDS $QIDS
 node freeze-v11.mjs
fi
if [[ "${TRAIN_ONLY:-1}" == "0" && ! -f models/results-benchmark.json ]]; then bash benchmark-v6.sh; fi
