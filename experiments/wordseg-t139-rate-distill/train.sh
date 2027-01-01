#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
X=../payank-t122-active-distill/trusted-features-private.u32
[[ "$(sha256sum "$X" | cut -d' ' -f1)" == c154a90d9afd7fe293b4bb008b320442f6a437ee16cf17fcb204d0cfad90e8e5 ]]
Y=../payank-t135-corrected-qat-distill/soft-targets-private.f32
[[ "$(sha256sum "$Y" | cut -d' ' -f1)" == 0622549f9cc5ff98218a79393c6f74b36eb9a7239154e579b805864a20990a44 ]]
g++ -O3 -std=c++17 qat.cpp -o qat
./qat rate60 "$X" 0.01432486979788792 60219 0 16 - 0 "$Y" > rate60.log & a=$!
./qat rate67 "$X" 0.01432486979788792 67725 0 16 - 0 "$Y" > rate67.log & b=$!
wait "$a"; wait "$b"
