#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
X=../payank-t122-active-distill/trusted-features-private.u32
[[ "$(sha256sum "$X" | cut -d' ' -f1)" == c154a90d9afd7fe293b4bb008b320442f6a437ee16cf17fcb204d0cfad90e8e5 ]]
g++ -O3 -std=c++17 qat.cpp -o qat
pids=()
for seed in 6101 2718 31415 20270101; do
 ./qat seed"$seed" "$X" 0.01432486979788792 0 0 2 - 0 > seed"$seed".log & pids+=("$!")
done
for p in "${pids[@]}";do wait "$p";done
