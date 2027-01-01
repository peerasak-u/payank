#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
test -f ../payank-t194-everyday-train/train-new-private.jsonl
test -f ../payank-t194-everyday-train/gate-aggregate.json
node extract.mjs
python prepare.py
g++ -O3 -std=c++17 qat.cpp -o qat
for seed in 6101 7103; do
 ./qat new-${seed} new-private.u32 .01432486979788792 .06 0 4 - 0 "$seed" new-targets-private.f32 >new-${seed}.log & a=$!
 ./qat repeat-${seed} repeat-private.u32 .01432486979788792 .06 0 4 - 0 "$seed" repeat-targets-private.f32 >repeat-${seed}.log & b=$!
 wait "$a"; wait "$b"
done
python pack.py
node evaluate.mjs
