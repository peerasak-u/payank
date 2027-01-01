#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
pids=()
for v in active random; do ./teacher "$v-features-private.u32" 18 8 "$v" 1 >"$v-teacher.log" & pids+=("$!");done
for p in "${pids[@]}"; do wait "$p";done
python teacher-package.py
node evaluate.mjs teacher > teacher-fit.log
python prepare.py >prepare.log
pids=()
for v in active random;do (
 for mode in teacher mix;do ./coordinate "$v-features-private.u32" "$v-$mode-private.f32" "$v-start-original.bin" "$v-start.bin" 2 .1 "$v-$mode" 18 >>"$v-student.log";done
 ) & pids+=("$!")
done
for p in "${pids[@]}";do wait "$p";done
python package.py
node evaluate.mjs student > fit.log
python pack.py
node verify-pack.mjs
