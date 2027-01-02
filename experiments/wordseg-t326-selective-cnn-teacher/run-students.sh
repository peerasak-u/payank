#!/bin/bash
set -euo pipefail
pids=()
for k in 0 1 2; do
 for s in 6101 7103; do
  ../T278-nested-distill-oof/student20-weighted selective-f$k-s$s ../rebuild/fold$k-train-private.u32 .01432486979788792 .06 0 4 - 0 $s outer$k-s$s-soft-private.f32 ../T277-long-gradient-oof/fold$k-weights-private.f32 >selective-f$k-s$s.log &
  pids+=($!)
 done
done
for p in "${pids[@]}"; do wait "$p"; done
