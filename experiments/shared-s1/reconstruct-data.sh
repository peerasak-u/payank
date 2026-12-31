#!/usr/bin/env bash
set -euo pipefail
# Run from repository experiments/. Regenerate ONLY independent corpora.
cd "$(dirname "$0")/.."
(cd wordseg-v4 && bash repro-data.sh)
(cd wordseg-v5-clean
 mkdir -p ../../../sources/talpco/tha
 curl -fLsS --retry 2 https://raw.githubusercontent.com/matbahasa/TALPCo/eb4746249830e2c0a8b192a464a74616da3e0453/tha/data_tha-token.txt -o ../../../sources/talpco/tha/data_tha-token.txt
 python dual.py
 python - <<'PY'
from pathlib import Path
s=Path('data.mjs').read_text().replace(",...wiki('dev')","").replace(",...wiki('train')","").replace("wikiManifest:sha(D+'/source-wiki-new.json'),","")
Path('data-rebuild-clean.mjs').write_text(s)
PY
 node data-rebuild-clean.mjs)
mkdir -p ../../lex-source
curl -fLsS --retry 2 https://kaikki.org/thwiktionary/raw-wiktextract-data.jsonl.gz -o ../../lex-source/th-wiktionary.jsonl.gz
(cd wordseg-v6-clean && python synthesize.py ../../../lex-source/th-wiktionary.jsonl.gz && python assemble.py)
(cd wordseg-v8 && python generate.py && python assemble.py)
for exp in shared-s1 shared-s2; do
 mkdir -p "$exp/data"
 cp wordseg-v8/work/data/{train,dev,lineage}.json* "$exp/data/"
 cp -a wordseg-v5-clean/{payank,lex} "$exp/"
done
sha256sum shared-s1/data/{train,dev}.jsonl
