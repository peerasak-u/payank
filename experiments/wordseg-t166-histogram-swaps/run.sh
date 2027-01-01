#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
B=../payank-t131-corrected-qat-dropPairs/zeroBase-ep2.bin
./swap ../payank-t158-natural-budget/repeat-private.u32 "$B" repeat >repeat-train.log &
p=$!
./swap ../payank-t158-natural-budget/new-private.u32 "$B" natural >natural-train.log &
q=$!
wait "$p";wait "$q"
python -B package.py
python -B pack.py
python -B trim.py
node evaluate.mjs >fit.log
