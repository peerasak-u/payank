#!/usr/bin/env bash
set -euo pipefail
cd /tmp/payank-next
while [ ! -s s10/models/official-aggregate.json ];do sleep 5;done
taskset -c 0 node speed-isolated-v46.mjs v39-f32 v46-cachehead s4/package s10/package > speed-isolated-v46.log 2>&1
PYTHONPATH=latte-site taskset -c 0 python bench-latte.py > latte-isolated.json 2> latte-isolated.log
touch s10/bench-complete
