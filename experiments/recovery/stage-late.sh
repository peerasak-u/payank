#!/usr/bin/env bash
set -euo pipefail
cd /tmp/payank-next
# Requires verified bootstrap data and private T1 soft-target + curated quality archives extracted at their original paths.
R=repo/experiments/recovery
# Common source + exact independent base datasets; no training in this step.
bash "$R/stage-recovery.sh"
cp "$R"/{prune-unused-length.mjs,package-parity.mjs,make-active-backup.py} .
# Published, already completed standalone candidates do not need optimizer retraining.
for n in s3 s4 s5 s6 s7 s8 s9; do
 a="repo/experiments/shared-$n/artifacts"
 if [ -s "$a/$n.tar.gz" ] && [ -s "$a/official-aggregate.json" ]; then
  mkdir -p "$n/package" "$n/models";tar -xzf "$a/$n.tar.gz" -C "$n/package"
  for f in frozen.json official-aggregate.json official-exact.json overlap.json;do cp "$a/$f" "$n/models/";done
  echo "Recovered published official candidate $n"
 fi
done
cp s3/package/span-prior.bin s3/models/span-prior.bin
# Exact independent syllable runs required for char student teacher-target remap.
(cd s3; node prepare.mjs > ../s3-prepare.log 2>&1)
mkdir -p s6/{data,models}
for f in train.jsonl dev.jsonl lineage.json;do ln -f "s3/data/$f" "s6/data/$f";done
cp s3/{features.mjs,kernels.mjs,kernels.wasm,rules.mjs,span-prior.mjs,dev-select-prior.mjs,parity-dev.mjs,node-loader.mjs,audit.py,weak-mask.mjs} s6/
cp repo/experiments/shared-s6/{train.py,syllable-features.mjs,runtime.mjs,prepare.mjs} s6/
cp -r s3/payank s3/lex s6/;cp s3/models/span-prior.bin s6/models/
(cd s6; node prepare.mjs > ../s6-prepare.log 2>&1)
# S7 fresh char-rate student
mkdir -p s7/{data,models}; for f in train.jsonl dev.jsonl lineage.json;do ln -f "s3/data/$f" "s7/data/$f";done
cp s1/prepare.mjs s1/weak-mask.mjs s7/;cp -r s1/payank s1/lex s7/
cp repo/experiments/shared-s7/{train.py,features.mjs,runtime.mjs,char-targets.py} s7/
cp s3/{syllable-features.mjs,kernels.mjs,kernels.wasm,rules.mjs,span-prior.mjs,dev-select-prior.mjs,parity-dev.mjs,node-loader.mjs,audit.py} s7/;cp s3/models/span-prior.bin s7/models/
cp repo/experiments/shared-s7/run-s7.sh .
# S8 shares exact S6 input data, with fresh weak-label objective.
mkdir -p s8/models;[ -e s8/data ] || ln -s ../s6/data s8/data
cp s6/{runtime.mjs,node-loader.mjs,features.mjs,syllable-features.mjs,kernels.mjs,kernels.wasm,rules.mjs,span-prior.mjs,dev-select-prior.mjs,parity-dev.mjs,audit.py} s8/; cp -r s6/payank s6/lex s8/;cp repo/experiments/shared-s8/train.py s8/;cp s6/models/span-prior.bin s8/models/
ln -f s4/models/teacher-train-logits.f16 s8/models/teacher-train-logits.f16;cp s4/models/teacher-train-logits.json s8/models/
cp repo/experiments/shared-s8/run-s8.sh .
# S9 quality-first private data archive required; reproduce exact corrected corpus from original base.
if [ -s curated-t4/curated.tsv ]; then
 python active-t3/apply-cuts.py
 node curated-t4/validate.mjs;node curated-t4/assemble.mjs
 mkdir -p s9/models
 cp s6/{prepare.mjs,features.mjs,syllable-features.mjs,weak-mask.mjs,kernels.mjs,kernels.wasm,runtime.mjs,dev-select-prior.mjs,node-loader.mjs,parity-dev.mjs,span-prior.mjs,rules.mjs,audit.py} s9/
 cp s3/train-span-prior.mjs s9/;cp -r s6/payank s6/lex s9/;cp repo/experiments/shared-s9/{train.py,quality-targets.py} s9/
 cp repo/experiments/shared-s9/run-s9.sh .
fi
