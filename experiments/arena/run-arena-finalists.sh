#!/usr/bin/env bash
set -euo pipefail
cd /tmp/payank-next
# Both finalist configurations already frozen before any official access; no selection/tuning from official individual errors.
for x in arena-c arena-c2; do
 (cd "$x"; BENCHMARK_DIR=/tmp/payank-next/verification/benchmark python audit.py) > "$x-audit.log" 2>&1
 node run-family.mjs "$x" 3 > "$x-official.log" 2>&1
 python aggregate-family.py "$x" >> "$x-official.log" 2>&1
done
