#!/usr/bin/env bash
set -euo pipefail
cd /tmp/payank-next/repo/experiments/wordseg-v4
mkdir -p source-v1 source-v2/data source-v3/data
cp ../wordseg/experiment/generate.py source-v1/
cp ../wordseg-v2/{create_data.py,fetch_wiki.py} source-v2/
cp ../wordseg-v2/data/{wiki-source.json,dev-manual.txt} source-v2/data/
cp ../wordseg-v3/{authored.py,fetch.py,prep.py,labels.mjs} source-v3/
cp ../wordseg-v3/data/sources.json source-v3/data/
cp ../wordseg-v2/data/wiki-source.json source-v3/data/v2-wiki-source.json
(cd source-v1 && python generate.py) &
(cd source-v2 && python create_data.py) &
(cd source-v3 && python authored.py) &
python - <<'PY' &
import json,urllib.request,pathlib,hashlib
p=pathlib.Path('source-v3/data');m=json.load(open(p/'sources.json'))
for k,n in [('openner','openner.jsonl'),('tatoeba','tatoeba.tsv.bz2')]:
 with urllib.request.urlopen(m[k]['url'],timeout=120) as r:b=r.read()
 assert hashlib.sha256(b).hexdigest()==m[k]['sha256'];(p/n).write_bytes(b);print('PINNED',k,len(b),flush=True)
PY
while [ "$(stat -c%s /tmp/payank-next/wiki-parquet/train-00000-of-00003.parquet 2>/dev/null || echo 0)" -lt 172699370 ] || [ "$(stat -c%s /tmp/payank-next/wiki-parquet/train-00001-of-00003.parquet 2>/dev/null || echo 0)" -lt 112085860 ] || [ "$(stat -c%s /tmp/payank-next/wiki-parquet/train-00002-of-00003.parquet 2>/dev/null || echo 0)" -lt 87130875 ]; do sleep 3; done
python -u /tmp/payank-next/restore-both-wiki.py
wait
(cd source-v3; python prep.py; node labels.mjs)
python contexts.py; V3_DATA_DIR=source-v3/data node data.mjs; node prepare.mjs
python - <<'PY'
import pathlib,json,hashlib
manifest=json.load(open('models/frozen.json'))
for p,h in manifest['sourceFiles'].items():assert hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()==h,p
print('Regenerated independent features and source data match frozen hashes')
PY
bash /tmp/payank-next/repo/experiments/recovery/rebuild-remainder.sh
