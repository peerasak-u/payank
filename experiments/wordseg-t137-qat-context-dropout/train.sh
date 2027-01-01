#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
X=../payank-t122-active-distill/trusted-features-private.u32
[[ "$(sha256sum "$X" | cut -d' ' -f1)" == c154a90d9afd7fe293b4bb008b320442f6a437ee16cf17fcb204d0cfad90e8e5 ]]
g++ -O3 -std=c++17 qat.cpp -o qat
./qat drop10 "$X" 0.01432486979788792 0 0 8 - 0 .10 >drop10.log & a=$!
./qat drop20 "$X" 0.01432486979788792 0 0 8 - 0 .20 >drop20.log & b=$!
wait "$a"; wait "$b"
