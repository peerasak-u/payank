#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
(cd ../wordseg-v4 && bash repro-data.sh)
mkdir -p ../../../sources/talpco/tha
curl -fLsS --retry 2 https://raw.githubusercontent.com/matbahasa/TALPCo/eb4746249830e2c0a8b192a464a74616da3e0453/tha/data_tha-token.txt -o ../../../sources/talpco/tha/data_tha-token.txt
if [ ! -f data/source-wiki-new.json ];then gzip -dk data/source-wiki-new.json.gz;fi
python fetch_new.py
python dual.py
node data.mjs
node prepare.mjs
