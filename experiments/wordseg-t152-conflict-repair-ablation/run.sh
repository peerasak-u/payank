#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
node extract.mjs >extract.log
python -B same-support.py
g++ -O3 -std=c++17 qat.cpp -o qat
for seed in 6101 7103; do
 ./qat control${seed} ../payank-t122-active-distill/trusted-features-private.u32 0.01432486979788792 0 0 2 - 0 "$seed" >control"$seed".log & a=$!
 ./qat repair${seed} trusted-features-private.u32 0.01432486979788792 0 0 2 - 0 "$seed" >repair"$seed".log & b=$!
 wait "$a"; wait "$b"
done
cmp control6101-ep2.bin ../payank-t131-corrected-qat-dropPairs/zeroBase-ep2.bin
python -B package.py
python -B pack.py
python -B trim.py
node evaluate.mjs >fit.log
