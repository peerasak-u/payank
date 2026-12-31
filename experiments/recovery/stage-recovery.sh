#!/usr/bin/env bash
set -euo pipefail
cd /tmp/payank-next
R=repo/experiments/recovery
mkdir -p s1/data s3/data t1/models s4/models s5/data s5/models s3/models
cp repo/experiments/shared-s1/{features.mjs,weak-mask.mjs} s1/
cp "$R/char-prepare.mjs" s1/prepare.mjs
cp -r repo/experiments/wordseg-v5-clean/{payank,lex} s1/
cp repo/experiments/grammar-fast/phonology.js s1/payank/dist/phonology.js
cp repo/experiments/shared-s3/*.mjs s3/
cp "$R/syllable-prepare.mjs" s3/prepare.mjs
cp "$R/s3-train.py" s3/train.py
cp repo/experiments/shared-s2/{features.mjs,kernels.mjs,rules.mjs,weak-mask.mjs} s3/
cp -r s1/{payank,lex} s3/
tar -xzf repo/experiments/shared-s2/artifacts/s2.tar.gz -C s3 ./kernels.wasm
cp repo/experiments/wordseg-v5-clean/audit.py s3/
cp "$R/t1-train.py" t1/train.py; cp "$R/distill-targets.py" t1/
ln -s ../s1/data t1/data
cp "$R/s4-train.py" s4/train.py; ln -s ../s3/data s4/data
cp "$R"/{checkpoint.py,test-checkpoint.py,fetch-benchmark.sh,finish-family.sh,finish-s4.sh,run-s5.sh,run-recovered.sh} .
cp repo/experiments/shared-s3/{run-family.mjs,aggregate-family.py} .
cp -r repo/experiments/authored-t2 ./authored-t2
cp repo/experiments/speed100-latte/{sentences.json,speed-family.mjs} .
for f in s1 s3; do for name in train.jsonl dev.jsonl lineage.json; do ln -f "repo/experiments/wordseg-v8/work/data/$name" "$f/data/$name"; done; done
cp s3/{prepare.mjs,features.mjs,syllable-features.mjs,weak-mask.mjs,train.py,kernels.mjs,kernels.wasm,runtime.mjs,dev-select-prior.mjs,node-loader.mjs,parity-dev.mjs,span-prior.mjs,train-span-prior.mjs,rules.mjs,audit.py} s5/; cp -r s3/{payank,lex} s5/
python authored-t2/generate.py; python authored-t2/assemble.py
printf '%s  %s\n' 62748ff8c3b8300f15217343b3afc769a79c238b97af09a179e9bc12349a87bf s3/data/train.jsonl 827c52de9270d07fa0e96e3f234b3be5962a76e1024530df0eaa73b7ffc2e756 s3/data/dev.jsonl f5fc1664e68ff627a51114dc6a37ebf78eb67973d8c1406a7ac21c529792e478 s5/data/train.jsonl | sha256sum -c -
