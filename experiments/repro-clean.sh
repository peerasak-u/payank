#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
# Reconstruct independent original source snapshots, without touching official test data.
(cd wordseg-v5 && bash repro-data.sh)
mkdir -p wordseg-v5-clean/data wordseg-v5-clean/models
python clean-source.py wordseg-v5/data wordseg-v5-clean/data wiki-new
cp wordseg-v5/data/{dual-train.jsonl,dual-dev.jsonl,source-wiki-new.json,source-wiki-new.json.gz} wordseg-v5-clean/data/
(cd wordseg-v5-clean && node prepare.mjs)
# Optional lexical augmentation source snapshot, verified by synthesize.py.
# Reuse locally pinned files in wordseg-v6-clean/data if available; otherwise
# restore the independently licensed raw Thai Wiktionary snapshot by checksum.
(cd wordseg-v6-clean && python synthesize.py)
