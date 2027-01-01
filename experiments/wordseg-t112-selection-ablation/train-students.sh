#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
python prepare.py >prepare.log
pids=()
for arm in disagreement rarity; do
 for mode in teacher mix; do
  ./coordinate "$arm-features-private.u32" "$arm-b18-$mode-private.f32" "$arm-b18-start-original.bin" "$arm-b18-start.bin" 2 .1 "$arm-student-b18-$mode" 18 >"$arm-$mode-student.log" &
  pids+=("$!")
 done
done
for p in "${pids[@]}"; do wait "$p"; done
python package-student.py
node eval-teacher.mjs student >fit.log
