#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
node test.mjs
test -f data/train.jsonl && test -f data/dev.jsonl
REV=08fb0d91d870da6ed3acb7bf2a5f676e88697ea0
mkdir -p benchmark/data benchmark/results
BASE="https://huggingface.co/datasets/iapp/OpenThai2.0-WordSeg-Benchmark/resolve/$REV"
for f in benchmark.py score.py thaiws.py fetch_sources.py build_testsets.py checksums.json sources.json requirements.txt NOTICE results/expected.json data/tud.jsonl data/pud.jsonl data/ws160.jsonl data/vistec.jsonl; do
  curl -fLsS --retry 2 "$BASE/$f" -o "benchmark/$f" &
done
wait
(cd benchmark && python -c 'import benchmark; benchmark.prepare()')
python audit.py
node diagnostic.mjs
if [ "${BATCH_REFERENCE:-0}" = 1 ]; then
  node bench_features.mjs tud pud ws160 vistec bestdd orchidndd khm
  python bench_infer.py tud pud ws160 vistec bestdd orchidndd khm
  node bench_decode.mjs tud pud ws160 vistec bestdd orchidndd khm
else
  node predict.mjs tud pud ws160 vistec bestdd orchidndd khm
fi
python score.py tud pud ws160 vistec bestdd orchidndd khm
