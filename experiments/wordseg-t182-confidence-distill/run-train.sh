#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
M=../payank-t170-social-budget/new-private.u32
for seed in 6101 7103; do
 ./qat control-${seed} "$M" .01432486979788792 .06 0 4 - 0 "$seed" ../payank-t171-domain-distill/old-targets-private.f32 >control-${seed}.log & a=$!
 ./qat discount-${seed} "$M" .01432486979788792 .06 0 4 - 0 "$seed" discount-targets-private.f32 >discount-${seed}.log & b=$!
 wait "$a";wait "$b"
 cmp control-${seed}-ep4.bin ../payank-t176-eight-level-qat/p06-${seed}-ep4.bin
 cmp control-${seed}-ep4.json ../payank-t176-eight-level-qat/p06-${seed}-ep4.json
done
