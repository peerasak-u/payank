#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
node extract.mjs >extract.log
python -B prepare-matrix.py
g++ -O3 -std=c++17 qat.cpp -o qat
for seed in 6101 7103; do
 ./qat base${seed} ../payank-t122-active-distill/trusted-features-private.u32 0.01432486979788792 .03 0 2 - 0 "$seed" >base"$seed".log & a=$!
 ./qat repeat${seed} repeat-private.u32 0.01432486979788792 .03 0 2 - 0 "$seed" >repeat"$seed".log & b=$!
 ./qat guideline${seed} new-private.u32 0.01432486979788792 .03 0 2 - 0 "$seed" >guideline"$seed".log & c=$!
 wait "$a"; wait "$b"; wait "$c"
done
cmp base6101-ep2.bin ../payank-t131-corrected-qat-dropPairs/zeroSparse-ep2.bin
python -B package.py;python -B pack.py;python -B trim.py
node evaluate.mjs >fit.log
