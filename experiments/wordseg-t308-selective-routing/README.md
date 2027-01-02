# T308 selective contextual expert — narrow diagnostic pass, no promotion

## Method

T304 showed a 25% direct contextual CNN blend improved unseen long words but worsened total Word F1. T308 fits a tiny context-expert router on a nested development split rather than choosing another blend threshold against the same held outputs. For each of two seeds and each outer group fold, train separate 20-bit, 3-bit-QAT hard-S sparse models (four epochs) and compact T304 16-channel int8 CNNs (eight epochs) on a single fold. Cross-fit those on each other fold; for each held outer fold, use only calibration predictions on the two complement folds from models fitted on the other complement fold. The held outer contributes neither its examples nor labels to those CNN/sparse/router fits. The final held predictions are from frozen T278 weighted sparse and frozen T304 int8 contextual models fitted to that outer complement. This is still a reused own-v13 grouped diagnostic, not an independent or official benchmark.

Router inputs contain no literal IDs: intercept, direction (add/remove a cut), clipped log absolute sparse and CNN signed margins, direction interactions, clipped log spans to adjacent sparse cuts, left consonant and right leading vowel indicators. EGC-stable legal gaps with opposing sparse/CNN signs only. Fit 10 FP32 ridge coefficients (40 bytes, penalty 20 except intercept) to isolated single-boundary word utility, `delta correct spans - .45 * delta predicted spans`, on 7,811 strict rows without dot/ฯ. This exclusion keeps abbreviation merging untouched. A fixed predicted utility cutoff > .10 and deterministic descending priority permit at most one accepted flip over any overlapping affected span; no tuning on held results. Rows with '.'/ฯ or non-EGC/nonlegal gaps retain sparse behavior.

All six single-fold CNN models quantized to int8 before scoring. The same exact grammar/abbreviation/mixed-token adapter and verifier produced 8,445 zero-mask held rows (7,513 groups) with exact text round-trip and same T278 baseline count reproduction. 9,248–9,653 disagreement examples per fit; verified outer-fold count exactly zero in each router fit. Calibration mean isolated-flip utility negative (~ −0.91 to −0.98), indicating widespread asymmetric expert errors.

## Fixed held OOF diagnostic

| Seed | T278 strict Word F1 | Router Word F1 | Delta (pp) | Long raw-OOV recall delta (pp) | Accepted / eligible |
|---|---:|---:|---:|---:|---:|
|6101|89.726579|89.743856|+0.017277|+0.025426|23 / 13,203|
|7103|89.653031|89.653451|+0.000420|0.000000|3 / 12,379|

Paired group bootstrap 95% CI (10,000 replicates): Word F1 delta [+0.001264,+0.016939] pp; long raw-OOV delta [−0.05208,+0.07764] pp (3,933 gold long raw-OOV spans). Both Word F1 deltas positive, the lower mean-word CI positive, and OOV no loss: preregistered diagnostic gate passes. However, the gains are negligible and sparse: only 22 and 3 rows selected for change, and three of six routers route no held candidates. The expert costs 6,125 bytes of raw quantized parameters plus a new CNN runtime and inference compute (not yet profiled). **No full transfer or promotion recommended** from this result alone. No official scores measured and no Pages changes.

The true nested calibration leak guard is implemented through the source-fold/score-fold/outer-fold assignment and explicit fold counts. Public evidence should include prereg-routing.json, prereg.json, router-core.mjs, train.py, run.sh, adapter.py, fit.mjs, fit.py, score.mjs, aggregate.py, router-aggregate.json, selection-aggregate.json and result-aggregate.json plus this report. Data, prediction logits, group counts, checkpoints and sufficient statistics remain in private scratch.
