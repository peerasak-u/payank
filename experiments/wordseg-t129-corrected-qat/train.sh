#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
X=../payank-t122-active-distill/trusted-features-private.u32
WARM=../payank-t114-granularity-ablation/final/hardS-mix-ep0/weights.bin
[[ "$(sha256sum "$X" | cut -d' ' -f1)" == c154a90d9afd7fe293b4bb008b320442f6a437ee16cf17fcb204d0cfad90e8e5 ]]
g++ -O3 -std=c++17 qat.cpp -o qat
pids=()
for spec in zeroBase:0.01432486979788792:0:0 zeroSparse:0.01432486979788792:.03:0 warmSparse:0.01432486979788792:.03:0;do
 IFS=: read -r name scale penalty adaptive <<<"$spec"
 warm=-; bias=0
 if [[ $name == warm* ]];then warm="$WARM";bias=.5736903910192552;fi
 ./qat "$name" "$X" "$scale" "$penalty" "$adaptive" 8 "$warm" "$bias" >"$name.log" & pids+=("$!")
done
for pid in "${pids[@]}";do wait "$pid";done
