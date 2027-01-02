#!/bin/bash
set -euo pipefail
for seed in 6101 7103; do
 ./native-qat16 C-s${seed} fit-matrix-private.u32 .01432486979788792 .06 0 16 - 0 "$seed" fit-hard-private.f32 fit-weight-private.f32 > C-s${seed}-private.log
done
