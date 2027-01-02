#!/bin/bash
set -euo pipefail
python prepare.py
for a in plain structured; do
 pids=()
 for k in 0 1 2; do for s in 6101 7103; do
 ../T278-nested-distill-oof/student20-weighted "$a-f$k-s$s" ../T338-natural-train-extended/new-f$k-private.u32 .01432486979788792 .06 0 4 - 0 "$s" "$a-f$k-s$s-private.f32" ../T341-combined-natural-nested/f$k-weights.f32 >"$a-f$k-s$s.log" &
 pids+=($!)
 done;done
 for p in "${pids[@]}";do wait "$p";done
done
