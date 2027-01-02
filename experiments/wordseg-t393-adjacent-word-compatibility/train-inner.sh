#!/bin/bash
set -euo pipefail
pids=()
for k in 0 1 2;do for h in 0 1;do
 ../T278-nested-distill-oof/teacher source$k-h$h-teacher source$k-half$h-private.u32 .01432486979788792 0 0 2 - 0 6101 >source$k-h$h-teacher-private.log &
 pids+=("$!")
done;done
for p in "${pids[@]}";do wait "$p";done
python targets.py
pids=()
for k in 0 1 2;do for s in 6101 7103;do
 ../T278-nested-distill-oof/student20-weighted source$k-s$s source$k-matrix-private.u32 .01432486979788792 .06 0 4 - 0 $s source$k-soft-private.f32 source$k-weights-private.f32 >source$k-s$s-private.log &
 pids+=("$!")
done;done
for p in "${pids[@]}";do wait "$p";done
python rounded.py
