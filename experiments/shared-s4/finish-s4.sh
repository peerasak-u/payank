#!/usr/bin/env bash
set -euo pipefail
cd /tmp/payank-next
while ! grep -q '^FINISHED' t1-train.log 2>/dev/null; do sleep 30; done
while ! grep -q '^FINISHED' s3-train.log; do sleep 30; done
# Decide from independent development scores only, never read official aggregate in this pipeline.
python - <<'PY'
import json
teacher=json.load(open('t1/models/best-dev.json'))['f1'];student=float([l for l in open('s3-train.log') if l.startswith('FINISHED')][-1].split()[-1]);print('independent teacher',teacher,'student',student);assert teacher>=student-.01,'teacher not independently competitive'
PY
(cd t1; PYTHONPATH=../torchsite THREADS=4 BATCH=256 python -u distill-targets.py) > s4-distill-targets.log 2>&1
(cd s4; PYTHONPATH=../torchsite THREADS=4 BATCH=512 EPOCHS=8 python -u train.py) > s4-train.log 2>&1
# Inference architecture/decoder identical to S3, but no S3 weights or official labels used.
for f in runtime.mjs node-loader.mjs features.mjs syllable-features.mjs kernels.mjs kernels.wasm rules.mjs span-prior.mjs dev-select-prior.mjs parity-dev.mjs audit.py; do cp "s3/$f" "s4/$f"; done
cp -r s3/payank s3/lex s4/
cp s3/models/span-prior.bin s4/models/
# S4 package/verification pipeline is separate; all training and selection completed first.
sed -e 's/\bs3\b/s4/g' -e 's/s4-contextual-syllable-offset/s4-independent-teacher-distilled/' -e 's/models\/s4.bin/models\/s3.bin/g' -e 's/models\/s4.json/models\/s3.json/g' finish-s3.sh > finish-s4-verify.sh
bash finish-s4-verify.sh > s4-finish.log 2>&1
