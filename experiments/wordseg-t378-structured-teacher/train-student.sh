#!/bin/bash
set -euo pipefail
node targets.mjs
for a in plain structured; do
 pids=()
 for k in 0 1 2; do for s in 6101 7103; do
 ../T278-nested-distill-oof/student20-weighted "$a-f$k-s$s" ../rebuild/fold$k-train-private.u32 .01432486979788792 .06 0 4 - 0 "$s" "$a-f$k-s$s-private.f32" ../T277-long-gradient-oof/fold$k-weights-private.f32 >"$a-f$k-s$s.log" &
 pids+=($!)
 done;done
 for p in "${pids[@]}"; do wait "$p";done
done
