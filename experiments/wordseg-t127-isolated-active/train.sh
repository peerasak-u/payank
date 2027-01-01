#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
node extract.mjs >extract.log
python verify-features.py
pids=()
for spec in hardS:1 soft85:.85; do id=${spec%:*};t=${spec#*:};./teacher trusted-features-private.u32 18 8 "$id" "$t" >"$id-teacher.log" & pids+=("$!");done
for p in "${pids[@]}";do wait "$p";done
python teacher-package.py && node evaluate.mjs teacher >teacher-fit.log && python prepare.py >prepare.log
pids=()
for variant in hardS soft85; do (for mode in teacher mix;do ./coordinate trusted-features-private.u32 "$variant-$mode-private.f32" "$variant-start-original.bin" "$variant-start.bin" 2 .1 "$variant-$mode" 18 >>"$variant-student.log";done)& pids+=("$!");done
for p in "${pids[@]}";do wait "$p";done
python package.py && node evaluate.mjs student >fit.log && python pack.py
python trim.py
node reference-fit.mjs >reference-fit.log
node verify-cap.mjs >cap-fit.log
