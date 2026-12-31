#!/usr/bin/env bash
set -euo pipefail
cd /tmp/payank-next
while [ ! -s t1/models/done.json ] || [ ! -s s3/models/done.json ]; do sleep 30; done
python - <<'PY'
import json
teacher=json.load(open('t1/models/done.json'))['best'];student=json.load(open('s3/models/done.json'))['best'];print('independent teacher',teacher,'student',student);assert teacher>=student-.01,'teacher not independently competitive'
PY
(cd t1; PYTHONPATH=..:../torchsite THREADS=4 BATCH=256 EPOCHS=6 python -u distill-targets.py) > s4-distill-targets.log 2>&1
(cd s4; PYTHONPATH=..:../torchsite THREADS=4 BATCH=512 EPOCHS=8 python -u train.py) > s4-train.log 2>&1
for f in runtime.mjs node-loader.mjs features.mjs syllable-features.mjs kernels.mjs kernels.wasm rules.mjs span-prior.mjs dev-select-prior.mjs parity-dev.mjs audit.py; do cp "s3/$f" "s4/$f"; done
cp -r s3/payank s3/lex s4/
cp s3/models/span-prior.bin s4/models/
bash finish-family.sh s4 > s4-finish.log 2>&1
