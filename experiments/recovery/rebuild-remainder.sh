#!/usr/bin/env bash
set -euo pipefail
cd /tmp/payank-next/repo/experiments
(cd wordseg-v5-clean
mkdir -p ../../../sources/talpco/tha
curl -fLsS --retry 2 https://raw.githubusercontent.com/matbahasa/TALPCo/eb4746249830e2c0a8b192a464a74616da3e0453/tha/data_tha-token.txt -o ../../../sources/talpco/tha/data_tha-token.txt
python dual.py
python - <<'PY'
from pathlib import Path
s=Path('data.mjs').read_text().replace(",...wiki('dev')","").replace(",...wiki('train')","").replace("wikiManifest:sha(D+'/source-wiki-new.json'),","")
Path('data-rebuild-clean.mjs').write_text(s)
PY
node data-rebuild-clean.mjs) > /tmp/payank-next/repro-v5.log 2>&1
mkdir -p ../../lex-source
curl -fLsS --retry 2 https://kaikki.org/thwiktionary/raw-wiktextract-data.jsonl.gz -o ../../lex-source/th-wiktionary.jsonl.gz
printf '%s  %s\n' '660dcdc5b1534f254af435694c5a978a335885548fa5f4d2adfc8b2aeeba7703' ../../lex-source/th-wiktionary.jsonl.gz | sha256sum -c -
(cd wordseg-v6-clean && python synthesize.py ../../../lex-source/th-wiktionary.jsonl.gz && python assemble.py && cp freeze-v6.mjs predict-v6.mjs benchmark-v6.sh work/) > /tmp/payank-next/repro-v6.log 2>&1
(cd wordseg-v8 && python generate.py && python assemble.py) > /tmp/payank-next/repro-v8.log 2>&1
printf '%s  %s\n' 62748ff8c3b8300f15217343b3afc769a79c238b97af09a179e9bc12349a87bf wordseg-v8/work/data/train.jsonl 827c52de9270d07fa0e96e3f234b3be5962a76e1024530df0eaa73b7ffc2e756 wordseg-v8/work/data/dev.jsonl | sha256sum -c -
