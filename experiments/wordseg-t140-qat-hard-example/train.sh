#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
X=../payank-t122-active-distill/trusted-features-private.u32
[[ "$(sha256sum "$X" | cut -d' ' -f1)" == c154a90d9afd7fe293b4bb008b320442f6a437ee16cf17fcb204d0cfad90e8e5 ]]
g++ -O3 -std=c++17 qat.cpp -o qat
[[ "$(sha256sum hard-mask-private.u8 | cut -d' ' -f1)" == 850b7b4340b07117738fbdf15be39ff6a09a26190fbd4ff530973c05cac89377 ]]
./qat normal "$X" 0.01432486979788792 0 0 8 - 0 hard-mask-private.u8 1 >normal.log & a=$!
./qat hard15 "$X" 0.01432486979788792 0 0 8 - 0 hard-mask-private.u8 1.5 >hard15.log & b=$!
wait "$a"; wait "$b"
for ep in 0 1 2 4 8; do cmp normal-ep$ep.bin ../payank-t131-corrected-qat-dropPairs/zeroBase-ep$ep.bin; cmp normal-ep$ep.json ../payank-t131-corrected-qat-dropPairs/zeroBase-ep$ep.json; done
