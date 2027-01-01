#!/bin/bash
set -euo pipefail
pids=()
for k in 0 1 2; do
 for s in 6101 7103; do
  ../T278-nested-distill-oof/student20-weighted balanced-f$k-s$s ../rebuild/fold$k-train-private.u32 .01432486979788792 .06 0 4 - 0 $s ../T278-nested-distill-oof/outer$k-soft-private.f32 fold$k-weights-private.f32 >balanced-f$k-s$s.log &
  pids+=($!)
 done
done
for p in "${pids[@]}"; do wait "$p"; done
