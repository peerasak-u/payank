# T310 single-bank width 21 / 22 — reject both

## Matched capacity experiment

Current sparse QAT hash table is b20 single bank. T310 increases only the index mask to b21 and b22, preserving all 31 feature slots, 3-bit codebook, fixed QAT scale 0.01432486979788792, sparsity penalty .06, four epochs, decoder threshold -.3, two seeds (6101/7103), the original own-v13 grouped 3-fold complements, order and hard-S labels. No SWA or additional sweep. The existing b20 unity check reproduced every ep0/1/2/4 binary and JSON byte-for-byte. No official/retired/supplemental benchmark data accessed.

Important verifier: the persisted original feature matrix was already masked to 20 bits, so learner-only width extension would be invalid. That error was caught from identical training checkpoint counts, before held scoring; the invalid attempt was stopped and discarded. The actual feature generator was regenerated with H=1<<22 as its only semantic change. All 10,698 raw training rows and 324,916 trusted positions replayed in original order, all labels/folds exact, and all 13,321,556 stored feature values reproduce their low 20 bits byte-exact. First 31 feature slots actually have nonzero bit20/bit21 on 4,900,561 / 4,985,911 occurrences. Train b21 and b22 with their intended masks from this wider matrix; widen actual runtime mask and packed decoder expected length accordingly.

All 12 training passes and actual rANS package encodings completed. Every wider packed weight matches its corresponding direct decoded weight; actual packed/standalone/direct tokenizers and independently recomputed legal boundary margins were checked on all held own-source rows. Strict Word F1 scores are on precisely 8,445 zero-mask rows, 7,513 groups, with 3,933 wholly Thai long raw-substring-OOV spans. Exact b20 TP/pred/gold and OOV counts reproduced existing T274 results. These reused own-source OOF diagnostics are not evidence of independent corpus performance.

## Results

| Seed | b20 strict Word F1 (%) | b21 (%) | b22 (%) | b21 delta pp | b22 delta pp |
|---|---:|---:|---:|---:|---:|
|6101|89.748428|89.641222|89.681667|−0.107206|−0.066761|
|7103|89.661561|89.708707|89.704113|+0.047146|+0.042552|

| Seed | b20 long OOV recall (%) | b21 (%) | b22 (%) | b21 delta pp | b22 delta pp |
|---|---:|---:|---:|---:|---:|
|6101|59.801678|58.835495|58.860920|−0.966184|−0.940758|
|7103|56.623443|55.682685|55.657259|−0.940758|−0.966184|

Paired group bootstrap 10,000 replicates, mean seed delta CI:
- b21 Word F1 [−0.123197,+0.064319] pp; long OOV [−1.651539,−0.261766] pp.
- b22 Word F1 [−0.111308,+0.090730] pp; long OOV [−1.690771,−0.224488] pp.

Stored six package bytes (actual runtime, abbreviation model, config, loader, rANS): b21 103,148–104,659 bytes, decoded table 2,097,152 bytes; b22 117,945–119,565 bytes, decoded table 4,194,304 bytes. These exceed the fixed 100,000-byte target even on subset-trained fold models. Both arms fail accuracy, OOV, and size gates. Do not train/promote full-width models based on these results. More capacity alone did not improve the strict whole-word objective; long novel surface recall worsened on both seeds.

Reproduction order: `node extract-wide.mjs`, `python split-wide.py`, `bash run.sh`, `node prepare.mjs`, `python pack.py`, `node score.mjs`, `python aggregate.py`. Parity count per width: 658,378 direct margin checks and 21,396 exact held token round-trips (two seeds).

Safe public reproduction: README.md, prereg.json, extract-wide.mjs (includes exact semantic change), extract-aggregate.json, split-wide.py, train.cpp, run.sh, prepare.mjs, unpack8.mjs, pack.py, score.mjs, aggregate.py, pack-aggregate.json, parity-aggregate.json, result-aggregate.json. Private raw features, fold matrices, checkpoint files, binaries, package weights and group-counts data stay local. No official inference run or live site change.
