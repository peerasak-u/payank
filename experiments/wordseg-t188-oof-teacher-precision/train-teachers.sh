#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
pids=()
for k in 0 1 2; do
 ./qat fold${k} ../payank-t184-crossfit-distill/fold${k}-train-private.u32 .01432486979788792 0 0 2 - 0 6101 fold${k}-hard-private.f32 >fold${k}.log &
 pids+=("$!")
done
for p in "${pids[@]}"; do wait "$p"; done
