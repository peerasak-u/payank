#!/bin/bash
set -euo pipefail
pids=()
for k in 0 1 2; do
 OPENBLAS_NUM_THREADS=2 OMP_NUM_THREADS=2 python train.py "$k" >fit$k.log 2>&1 &
 pids+=($!)
done
for p in "${pids[@]}"; do wait "$p"; done
