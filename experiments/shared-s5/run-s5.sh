#!/usr/bin/env bash
set -euo pipefail
cd /tmp/payank-next
while ! grep -q '^FINISHED' s3-train.log; do sleep 20; done
cd s5
node prepare.mjs > ../s5-prepare.log 2>&1
node train-span-prior.mjs > ../s5-span-prior.log 2>&1
PYTHONPATH=../torchsite THREADS=4 BATCH=512 EPOCHS=8 python -u train.py > ../s5-train.log 2>&1
cd ..
sed -e 's/\bs3\b/s5/g' -e 's/s5-contextual-syllable-offset/s5-authored-teacher-data/' -e 's/models\/s5.bin/models\/s3.bin/g' -e 's/models\/s5.json/models\/s3.json/g' finish-s3.sh > finish-s5-verify.sh
bash finish-s5-verify.sh > s5-finish.log 2>&1
