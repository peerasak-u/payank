#!/bin/bash
set -euo pipefail
g++ -O3 -std=c++17 -DWIDTH=20 signed-qat.cpp -o signed-qat
for held in 0 1 2; do
 pids=()
 for seed in 6101 7103; do
  ./signed-qat "S-f${held}-s${seed}" "../T446-capacity-ceiling/fold${held}-matrix-private.u32" .01432486979788792 .06 0 16 - 0 "$seed" "../T446-capacity-ceiling/fold${held}-hard-private.f32" "../T446-capacity-ceiling/fold${held}-weight-private.f32" ../T464-reverse-transfer-diagnostic/uniform-penalty-private.f32 >"S-f${held}-s${seed}-private.log" & pids+=("$!")
 done
 for pid in "${pids[@]}";do wait "$pid";done
done
