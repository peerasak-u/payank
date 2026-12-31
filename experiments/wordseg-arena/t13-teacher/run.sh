#!/usr/bin/env bash
set -euo pipefail
cd /tmp/payank-next/arena-distill/t13-teacher
until [[ -s /tmp/payank-next/s13/models/official-aggregate.json ]]; do sleep 10; done
echo START $(date -u)
export PYTHONPATH=/tmp/payank-next:/tmp/payank-next/torchsite THREADS=5 OMP_NUM_THREADS=5 MKL_NUM_THREADS=5 OPENBLAS_NUM_THREADS=1
if [[ ! -s prepared.json ]]; then python prepare.py; fi
if [[ ! -s data/dev.rows.json ]]; then node prepare_dev.mjs; fi
python -u train.py
python -u distill.py
echo FINISH $(date -u)
