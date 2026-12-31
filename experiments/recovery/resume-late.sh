#!/usr/bin/env bash
set -euo pipefail
cd /tmp/payank-next
# Restore verified active checkpoint archive after stage-late (exact fingerprint on each trainer).
for n in s7 s8 s9;do
 if [ -s "$n/models/official-aggregate.json" ];then echo "$n already completed";continue;fi
 if [ -f "run-$n.sh" ];then (bash "run-$n.sh" > "$n-pipeline.log" 2>&1) & fi
done
wait
