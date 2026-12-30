#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p source-v1 source-v2/data source-v3/data
cp ../wordseg/experiment/generate.py source-v1/
cp ../wordseg-v2/{create_data.py,fetch_wiki.py} source-v2/
cp ../wordseg-v2/data/{wiki-source.json,dev-manual.txt} source-v2/data/
cp ../wordseg-v3/{authored.py,fetch.py,prep.py,labels.mjs} source-v3/
cp ../wordseg-v3/data/sources.json source-v3/data/
cp ../wordseg-v2/data/wiki-source.json source-v3/data/v2-wiki-source.json
(cd source-v1 && python generate.py)
(cd source-v2 && python create_data.py && python fetch_wiki.py)
(cd source-v3 && python authored.py && python fetch.py && python prep.py && node labels.mjs)
python contexts.py
V3_DATA_DIR=source-v3/data node data.mjs
node prepare.mjs
python - <<'PY'
import pathlib,json,hashlib
manifest=json.load(open('models/frozen.json'))
for p,h in manifest['sourceFiles'].items():assert hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()==h,p
print('Regenerated independent features and source data match frozen hashes')
PY
