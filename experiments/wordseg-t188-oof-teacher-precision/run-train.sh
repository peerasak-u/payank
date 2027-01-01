#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
M=../payank-t170-social-budget/new-private.u32
pids=()
for seed in 6101 7103; do
 ./qat teacher3-${seed} "$M" .01432486979788792 .06 0 4 - 0 "$seed" teacher3-targets-private.f32 >teacher3-${seed}.log &
 pids+=("$!")
done
for p in "${pids[@]}"; do wait "$p"; done
