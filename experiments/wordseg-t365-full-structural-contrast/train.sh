#!/bin/bash
set -euo pipefail
pids=()
for seed in 6101 7103;do
 ../T278-nested-distill-oof/student20-weighted "full-s$seed" full-train-private.u32 .01432486979788792 .06 0 4 - 0 "$seed" full-soft-private.f32 full-weights-private.f32 >"full-s$seed.log" & pids+=($!)
done
for p in "${pids[@]}";do wait "$p";done
