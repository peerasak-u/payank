#!/bin/bash
set -euo pipefail
for seed in 6101 7103; do
 for arm in D R F U; do
  ./adaptive-qat ${arm}-s${seed} ../T449-duration-full-fit/fit-matrix-private.u32 .01432486979788792 .06 0 16 - 0 "$seed" ../T449-duration-full-fit/fit-hard-private.f32 ../T449-duration-full-fit/fit-weight-private.f32 "${arm}-penalty-private.f32" > "${arm}-s${seed}-private.log"
 done
 for ep in 0 1 2 4 8 16; do
  for ext in bin json;do cmp D-s${seed}-ep${ep}.$ext ../T449-duration-full-fit/C-s${seed}-ep${ep}.$ext; done
 done
done
