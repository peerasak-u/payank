#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
pids=()
for spec in hardS:1 soft85:.85 soft50:.5 hardL:0; do
 id=${spec%:*}; t=${spec#*:}; ./teacher trusted-features-private.u32 18 8 "$id" "$t" >"$id-teacher.log" & pids+=("$!")
done
for p in "${pids[@]}";do wait "$p";done
python teacher-package.py
node evaluate.mjs teacher >teacher-fit.log
