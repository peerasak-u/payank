#!/bin/bash
set -euo pipefail
for seed in 6101 7103; do
 pids=()
 for k in 0 1 2; do
  OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python train.py "$k" "$seed" >"fit$k-s$seed.log" 2>&1 & pids+=($!)
  ../T274-width-oof/student18 "sparse-f$k-s$seed" "../T278-nested-distill-oof/inner$k-private.u32" .01432486979788792 .06 0 4 - 0 "$seed" "../T308-selective-routing/fit$k-hard-private.f32" >"sparse-f$k-s$seed.log" 2>&1 & pids+=($!)
 done
 for p in "${pids[@]}";do wait "$p";done
done
