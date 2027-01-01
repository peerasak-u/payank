#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
M=../payank-t170-social-budget/new-private.u32
T=../payank-t171-domain-distill/old-targets-private.f32
for seed in 6101 7103; do
 ./qat p03-${seed} "$M" .01432486979788792 .03 0 4 - 0 "$seed" "$T" >p03-${seed}.log & a=$!
 ./qat p06-${seed} "$M" .01432486979788792 .06 0 4 - 0 "$seed" "$T" >p06-${seed}.log & b=$!
 wait "$a";wait "$b"
done
