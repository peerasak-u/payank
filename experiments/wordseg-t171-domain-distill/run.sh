#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
M=../payank-t170-social-budget/new-private.u32
for seed in 6101 7103; do
 for arm in hard old dual; do
 ./qat "${arm}${seed}" "$M" .01432486979788792 .03 0 2 - 0 "$seed" "$arm-targets-private.f32" >"${arm}${seed}.log" &
 done
 wait
done
cmp hard6101-ep2.bin ../payank-t170-social-budget/social6101-ep2.bin
cmp hard7103-ep2.bin ../payank-t170-social-budget/social7103-ep2.bin
python -B package.py;python -B pack.py;python -B trim.py
node evaluate.mjs >fit.log
