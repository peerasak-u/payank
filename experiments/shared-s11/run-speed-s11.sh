#!/usr/bin/env bash
set -euo pipefail
cd /tmp/payank-next
while [ ! -s s11/models/official-aggregate.json ];do sleep 5; done
taskset -c 0 node speed-isolated-s11.mjs v46-cachehead s4/package s10/package s11/package > speed-isolated-s11.log 2>&1
PYTHONPATH=latte-site taskset -c 0 python bench-latte.py > latte-isolated-s11.json 2> latte-isolated-s11.log
touch s11/bench-complete
