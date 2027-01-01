#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
M=../payank-t170-social-budget/new-private.u32
T=../payank-t171-domain-distill/old-targets-private.f32
for seed in 6101 7103; do
 ./qat16 p06-${seed} "$M" .01432486979788792 .06 0 4 - 0 "$seed" "$T" >p06-${seed}.log & a=$!
 ./qat16 p10-${seed} "$M" .01432486979788792 .10 0 4 - 0 "$seed" "$T" >p10-${seed}.log & b=$!
 ./qat8 control8-p10-${seed} "$M" .01432486979788792 .10 0 4 - 0 "$seed" "$T" >control8-p10-${seed}.log & c=$!
 wait "$a";wait "$b";wait "$c"
done
