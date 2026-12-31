#!/usr/bin/env bash
set -euo pipefail
cd /tmp/payank-next
# Same clean S12 data, no benchmark input; T1 offline structured teacher preselected from independent half-dev.
while [ ! -s s12/data/train.index.jsonl ] || [ ! -s s12/models/teacher-train-logits.json ];do sleep 10;done
cd arena-distill
OMP_NUM_THREADS=1 MKL_NUM_THREADS=1 THREADS=1 PYTHONPATH=/tmp/payank-next/torchsite taskset -c 0 python -u structured_targets.py --student-data /tmp/payank-next/s12/data --out /tmp/payank-next/arena-distill/teacher-structured.f16 > ../arena-c3-targets.log 2>&1
cd ../arena-c3
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 MKL_NUM_THREADS=1 taskset -c 0 python -u pilot.py > ../arena-c3-train.log 2>&1
node dev.mjs > ../arena-c3-dev.log 2>&1
