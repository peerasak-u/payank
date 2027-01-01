#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
python prepare.py >prepare.log
pids=()
for variant in hardS soft85 soft50 hardL;do
 (
 for mode in teacher mix;do 
 ./coordinate trusted-features-private.u32 "$variant-$mode-private.f32" "$variant-start-original.bin" "$variant-start.bin" 2 .1 "$variant-$mode" 18 >>"$variant-student.log"
 done
 ) & pids+=("$!")
done
for p in "${pids[@]}";do wait "$p";done
python package.py
node evaluate.mjs student >fit.log
