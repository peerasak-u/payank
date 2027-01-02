#!/bin/bash
set -euo pipefail
p=../T449-duration-full-fit
for seed in 6101 7103; do
 for arm in D A; do 
 ./lattice-qat "${arm}-s${seed}" "$p/fit-matrix-private.u32" .01432486979788792 .06 0 16 - 0 "$seed" "$p/fit-hard-private.f32" "$p/fit-weight-private.f32" > "${arm}-s${seed}-private.log"
 done
 for ep in 4 16; do for ext in bin json; do cmp "D-s${seed}-ep${ep}.${ext}" "$p/C-s${seed}-ep${ep}.${ext}"; done; done
done
