#!/usr/bin/env bash
set -euo pipefail
cd /tmp/payank-next
# Prepare exact independent train/dev with stable raw-run keys, then train from deterministic seed or restored epoch.
(cd s3; node prepare.mjs > ../s3-prepare.log 2>&1; node train-span-prior.mjs > ../s3-span-prior.log 2>&1; PYTHONPATH=..:../torchsite THREADS=4 BATCH=512 EPOCHS=8 python -u train.py > ../s3-train.log 2>&1) &
s3pid=$!
(cd s1; node prepare.mjs > ../s1-prepare.log 2>&1; cd ../t1; PYTHONPATH=..:../torchsite THREADS=3 BATCH=256 EPOCHS=6 python -u train.py > ../t1-train.log 2>&1) &
tpid=$!
(bash finish-family.sh s3 > s3-finish.log 2>&1) &
(bash finish-s4.sh > s4-pipeline.log 2>&1) &
(bash run-s5.sh > s5-pipeline.log 2>&1) &
wait "$s3pid" "$tpid"
wait
