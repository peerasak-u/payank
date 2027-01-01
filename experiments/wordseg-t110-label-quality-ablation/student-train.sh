#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
python prepare-student.py > prepare-student.log
pids=()
for regime in clean weak; do
 for mode in teacher mix; do
  ./coordinate "$regime-features-private.u32" "$regime-b18-$mode-private.f32" "$regime-b18-start-original.bin" "$regime-b18-start.bin" 2 .1 "$regime-b18-$mode" 18 > "$regime-student-$mode.log" & pids+=("$!")
 done
done
for p in "${pids[@]}";do wait "$p";done
python student-package.py
node evaluate.mjs student >fit.log
