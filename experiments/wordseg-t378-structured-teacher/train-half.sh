#!/bin/bash
set -euo pipefail
python split.py
for s in 6101 7103; do
 pids=()
 for k in 0 1 2; do for h in 0 1; do
 ../T278-nested-distill-oof/student20 half-f$k-h$h-s$s fit-f$k-h$h-private.u32 .01432486979788792 .06 0 4 - 0 $s hard-f$k-h$h-private.f32 >half-f$k-h$h-s$s.log &
 pids+=($!)
 done;done
 for p in "${pids[@]}"; do wait "$p";done
done
