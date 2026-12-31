#!/usr/bin/env bash
set -euo pipefail
cd /tmp/payank-next
REV=08fb0d91d870da6ed3acb7bf2a5f676e88697ea0
mkdir -p verification/benchmark/data verification/benchmark/results
BASE="https://huggingface.co/datasets/iapp/OpenThai2.0-WordSeg-Benchmark/resolve/$REV"
for f in benchmark.py score.py thaiws.py fetch_sources.py build_testsets.py checksums.json sources.json requirements.txt NOTICE results/expected.json data/tud.jsonl data/pud.jsonl data/ws160.jsonl data/vistec.jsonl; do
 curl -fLsS --retry 2 "$BASE/$f" -o "verification/benchmark/$f" &
done
wait
(cd verification/benchmark && python -c 'import benchmark; benchmark.prepare()')
