# T328 — full orthographic feature-capacity ablation

## Protocol

Test the user's consonant/vowel/coda and syllable-shape pattern hypothesis against the exact T274 sparse b20 hard QAT baseline. Same raw v13 10,698 rows, original group folds, 329,189 legal gaps, 324,916 trusted positions, all 13,321,556 stored first-41 feature values and original S/L labels/order/folds reproduced exactly from raw. Extract full original orthographic abstract slots 41–60 from the 81-slot source generator (character-class left/right/cross grams, syllable and adjacent position/shape). Arm add20 has 51 active slots: original 0–30 + 41–60. Arm replace10 has exactly 31 active slots, replacing literal context 21–30 with first ten class-shape slots 41–50. Both share original b20 3-bit codebook, fixed scale .01432486979788792, sparsity penalty .06, four epochs, two seeds 6101/7103, threshold -.3, identical own-source grouped complements and hard S objective. Original T274 b20 31-active source recompiled with configurable row/active size, and unity fit reproduced ep0/1/2/4 raw and config bytes. No test/official/supplement data used; no held threshold adjustment or additional sweep.

Faithful native runtime patch uses existing hash and syllable arrays in the original grammar decoder; no extra dictionary, features runtime import or duplicate syllable parse. Integer sums computed directly using exactly selected feature indices. Both variants retain unchanged legal gaps, non-Thai and abbreviation postprocessing. All native weights packed through actual existing rANS format; each exact decoded array compared to direct model. Complete independent source-generator integer sum parity per arm on 658,378 held legal logits (two seeds), legal count checks, and 21,396 exact held token checks per arm (all 10,698 rows x2). Original baseline vs helper-only zero-shape runtime token parity; candidate native vs actual compressed and plain package tokens byte-identical. All roundtrip exact. Exact original T274 baseline strict Word and OOV counts reproduced.

## Results

| Seed | Base Word F1 (%) | Add20 (%) | Delta pp | Replace10 (%) | Delta pp |
|---|---:|---:|---:|---:|---:|
|6101|89.748428|89.699063|−0.049366|88.629723|−1.118705|
|7103|89.661561|89.677549|+0.015988|88.582469|−1.079093|

| Seed | Base long OOV (%) | Add20 (%) | Delta pp | Replace10 (%) | Delta pp |
|---|---:|---:|---:|---:|---:|
|6101|59.801678|59.013476|−0.788202|53.140097|−6.661581|
|7103|56.623443|58.784643|+2.161200|52.885838|−3.737605|

Metrics on same 8,445 zero-mask original-gold rows, 7,513 source roots, 3,933 wholly Thai long raw-substring-OOV spans. 10,000 paired source-root bootstrap replicates, mean seed delta 95% CI:
- add20 Word [−0.144254,+0.111407] pp; long OOV [−0.353288,+1.703080] pp.
- replace10 Word [−1.255082,−0.938720] pp; long OOV [−6.376534,−4.017062] pp.

Both predeclared gates FAIL. Replacing ten literal local features with the corresponding coarse shape grams causes consistently large regression, including OOV; shape information does not simply substitute for literal contextual features. Adding all twenty shape slots is mixed by seed, not demonstrated broad improvement. This does not establish that orthographic structure generally cannot improve the model, only that these fixed existing class/shape slots under this objective did not. No full model transfer, official inference, or deployment.

## Size/runtime cost

Actual six fold packages per variant (runtime, abbr, config, loader and rANS) all <100,000 bytes; add20 85,657–86,585B, replace10 88,962–89,627B. Both decode to the same 1,048,576-byte int8 hash table. Same feature count does not imply same compressed byte size (replace10 higher due changed histogram). Brotli runtime base 5,156B → add20 5,402B (+246B) / replace10 5,226B (+70B); plain source base 14,339B →15,150B (+811) /14,636B (+297). No full-data package measured; only fold fits.

Warm Node CPU tokenizer on 100 fixed held own-training fold0 raw rows, 5 warmups/15 alternating rotations, excludes model load and includes roundtrip check. Seed6101 medians base 14.290ms, add20 37.369ms (paired 2.615×), replace10 30.319ms (2.178×). Seed7103 base 14.300ms, add20 36.818ms (2.578×), replace10 30.186ms (2.109×). Actual runtime comparison but own-source sample only, not user device or official benchmark speed. Substantial speed cost from class lookup and ngram recomputation reinforces rejection.

Reproduction: `node extract.mjs`, `python split.py`, `bash run.sh`, `node prepare.mjs`, `python pack.py`, `node score.mjs`, `python aggregate.py`, `node speed.mjs`. Code and aggregate results retained separately. Private feature matrices, group counts, checkpoint binaries, package weights raw data remain private. No repo or Pages change.
