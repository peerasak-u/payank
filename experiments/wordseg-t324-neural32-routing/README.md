# T324 — stronger CNN32 selective routing, narrow diagnostic pass

## Fixed protocol

T323's 32-channel model independently improved Word F1 substantially over the 16-channel expert yet its 25% uniform blend with T274 b18 worsened broad segmentation. Test the already-fixed T308 nested selective router without changing any features, utility, ridge, cutoff, nonoverlap rule, abbreviation exclusions, bootstrap seed, or gate. Inner calibration fits b18 hard-label sparse QAT (fixed four epochs) and width32/expansion64 CNNs (eight epochs, same learning settings, per-layer int8 before held inference) on each single own-v13 fold and both original seeds. Six sparse + six CNN fits completed. Inner sparse matrices and hard S targets exactly identical to original M[F==k] for 108,781 / 109,233 / 106,902 positions. CNN single-fold training/score fold assignment asserts exact complement, 107,636 / 108,080 / 105,826 stable positions. Outer inference is entirely frozen T274 b18 and T323 CNN32; each outer router fit saw crossfitted margins and utility labels only from two complement folds. Verified zero outer-fold calibration rows for all six fits. No official or held supplemental data accessed; this is reuse of own grouped diagnostics.

The fixed 10-feature ridge model predicts isolated flip utility delta TP − 0.45 delta predicted spans from direction, sparse/CNN confidence, geometry and consonant/vowel indicators, no literal IDs. Ridge=20 except intercept, FP32 coefficients; select only predicted utility >0.10 in descending rank, nonoverlapping affected words, EGC-stable permitted gaps with disagreement. Rows with dot/ฯ fixed sparse-only. All 7,811 strict calibration rows (excluding punctuation) contribute only where there is disagreement. Six router fits have 7,223–7,536 calibration candidates, mean isolated utility −0.809 to −0.743. Inference verifies full text exact roundtrip and baseline Word/OOV counts. No post-held tuning.

## Results

| Seed | b18 strict Word F1 (%) | Router (%) | Word delta pp | b18 long raw OOV (%) | Router (%) | OOV delta pp |
|---|---:|---:|---:|---:|---:|---:|
|6101|89.072127|89.108911|+0.036784|57.818459|58.352403|+0.533944|
|7103|89.197120|89.235962|+0.038843|56.292906|56.699720|+0.406814|

Word F1 and OOV counts cover exactly 8,445 zero-mask rows, 7,513 source roots and 3,933 long wholly Thai raw-substring-OOV spans. Mean paired source-cluster bootstrap 95% CI (10,000 replicates): Word F1 [+0.011120,+0.063379] pp, long OOV recall [+0.239352,+0.707905] pp. Predeclared diagnostic criterion passes on both seeds and positive lower Word CI with no OOV loss. However broad gain is only +0.0378 pp on average, not enough for full-model transfer or deployment given cost. No claim of independent broad improvement, new winner or official score.

Routing:
- 6101: 166/10,046 eligible disagreement gaps (1.65%); 83 cuts added and 83 removed; 163/8,445 rows selected (1.93%).
- 7103: 104/9,276 eligible disagreement gaps (1.12%); 22 cuts added and 82 removed; 103/8,445 rows selected (1.22%).

The router contributes measured improvement on these grouped diagnostics but still has to calculate the CNN32 margins for all eligible Thai runs before determining disagreement; selecting few outputs does not save expert compute. This matters more than the 40-byte router coefficient array.

## Capacity and cost

Frozen expert cost from T323: 20,257 int8 parameters + 23 FP32 scales = 20,349 raw bytes; nominal 16,800 MAC per Thai run position. T323 actual b18 fold component subtotal (plain sparse runtime, abbreviation payload, config, rANS, expert arrays/scales) 82,306–82,620 bytes. This router adds 40 coefficient bytes and 1,392 bytes unminified router source (subtotal 83,738–84,052 bytes); neural runtime/loader/metadata are still missing and full-data weights could differ. Not shipped size proof. T323 dequantized NumPy-only expert forward median 17.245ms/100 fixed training runs (4,151 positions), not full-tokenizer or user-device latency. T324 routing-only Node benchmark on 100 fixed held own-source Thai runs (3,868 UTF16 units, seed6101, 148 disagreement candidates, two flips), precomputed margins: median 0.370ms, p90 1.078ms per 100 runs in 20 repeats after warm-up. Router overhead is small compared with having to run expert; no end-to-end measured runtime or promotion.

Reproduction: `python input-audit.py`, `python adapter.py`, `bash run.sh`, `node fit.mjs`, `OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python fit.py`, `node score.mjs`, `python aggregate.py`, `node cost.mjs`. All artifacts saved privately. Public-safe code and aggregate reports separate; sufficient statistics, prediction logits, weights, group counts, and private source data not published. Repo and GitHub Pages unchanged.
