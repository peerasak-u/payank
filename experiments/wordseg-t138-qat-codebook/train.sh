#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
X=../payank-t122-active-distill/trusted-features-private.u32
[[ "$(sha256sum "$X" | cut -d' ' -f1)" == c154a90d9afd7fe293b4bb008b320442f6a437ee16cf17fcb204d0cfad90e8e5 ]]
g++ -O3 -std=c++17 qat.cpp -o qat
./qat zeroBase "$X" 0.01432486979788792 0 0 8 - 0 -127 -32 0 33 > zeroBase.log & a=$!
./qat neg96 "$X" 0.01432486979788792 0 0 8 - 0 -96 -32 0 32 > neg96.log & b=$!
./qat neg64 "$X" 0.01432486979788792 0 0 8 - 0 -64 -16 0 32 > neg64.log & c=$!
./qat posTwo "$X" 0.01432486979788792 0 0 8 - 0 -64 16 0 48 > posTwo.log & d=$!
wait "$a"; wait "$b"; wait "$c"; wait "$d"
