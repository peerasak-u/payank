#!/bin/bash
set -euo pipefail
pids=()
for k in 0 1 2; do for s in 6101 7103; do for arm in new repeat; do
 ../T289-balanced-span-hardness/student-spans $arm-f$k-s$s $arm-f$k-private.u32 .01432486979788792 .06 0 4 - 0 $s f$k-soft-private.f32 f$k-weights-private.f32 ../T289-balanced-span-hardness/fold$k-spans-private.u32 >$arm-f$k-s$s.log &
 pids+=($!)
done;done;done
for p in "${pids[@]}"; do wait "$p"; done
