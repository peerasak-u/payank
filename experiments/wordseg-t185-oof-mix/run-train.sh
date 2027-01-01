#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
M=../payank-t170-social-budget/new-private.u32
for seed in 6101 7103; do
 ./qat mix4-${seed} "$M" .01432486979788792 .06 0 4 - 0 "$seed" mix4-targets-private.f32 >mix4-${seed}.log & a=$!
 ./qat mix6-${seed} "$M" .01432486979788792 .06 0 4 - 0 "$seed" mix6-targets-private.f32 >mix6-${seed}.log & b=$!
 wait "$a";wait "$b"
done
