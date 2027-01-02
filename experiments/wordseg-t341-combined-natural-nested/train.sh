#!/bin/bash
set -euo pipefail
pids=()
for k in 0 1 2;do for s in 6101 7103;do for a in repeat new;do
 ../T278-nested-distill-oof/student20-weighted $a-f$k-s$s ../T338-natural-train-extended/$a-f$k-private.u32 .01432486979788792 .06 0 4 - 0 $s f$k-soft.f32 f$k-weights.f32 >$a-f$k-s$s.log &
 pids+=($!)
done;done;done
for p in "${pids[@]}";do wait "$p";done
