#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
M=../payank-t170-social-budget/new-private.u32
T=../payank-t171-domain-distill/old-targets-private.f32
for seed in 6101 7103; do
 ./qat cap45-${seed} "$M" .01432486979788792 45000 0 8 - 0 "$seed" "$T" >cap45-${seed}.log & a=$!
 ./qat cap58-${seed} "$M" .01432486979788792 58000 0 8 - 0 "$seed" "$T" >cap58-${seed}.log & b=$!
 wait "$a";wait "$b"
done
