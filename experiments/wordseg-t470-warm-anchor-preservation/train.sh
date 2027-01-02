#!/bin/bash
set -euo pipefail
g++ -O3 -std=c++17 -DWIDTH=20 warm-qat.cpp -o warm-qat
for seed in 6101 7103; do
 pids=()
 for arm in H A; do
  ./warm-qat "${arm}-s${seed}" "${arm}-matrix-private.u32" .014324869961 0 0 4 ../T340-natural-distill-frozen/b20-6101-ep4.bin -0.91095733643 "$seed" "${arm}-target-private.f32" unit-weight-private.f32 ../T464-reverse-transfer-diagnostic/uniform-penalty-private.f32 >"${arm}-s${seed}-private.log" & pids+=("$!")
 done
 for pid in "${pids[@]}";do wait "$pid";done
done
for p in [AH]-s*-ep0.bin;do cmp "$p" ../T340-natural-distill-frozen/b20-6101-ep4.bin;done
