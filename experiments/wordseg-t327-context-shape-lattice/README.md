# T327 learned neural-context + word-shape lattice — positive diagnostic, reject deployment

T315 learned exact-word arc likelihood from structural shape and sparse-margin geometry, while T324's stronger CNN32 could improve selective individual routing. T327 tests CNN evidence *inside* an exact-span scorer. Reuse T315's identical restricted candidate lattice, 30 existing abstract shape features, bounded max four outgoing arcs per node, one uncertain optional interior cut per baseline token, skip at most one weak baseline cut, and fixed DP objective sum(P(exact span)−.45) with original baseline tie preference. All dot/ฯ rows pass through untouched. Fit paired pure shape and shape+CNN models (the same candidate arcs/labels) with logistic C=.1 and float32 parameters. The extra 8 features summarize bounded CNN signed edge logits, minimum edge, strongest interior, mean interior and positive interior mass, evidence coverage and missing endpoint fraction. Missing EGC endpoints fall back to sparse signed margins with explicit missing indicator. No literal lexical IDs or dictionary.

Nested calibration uses only T324 frozen b18 hard sparse and CNN32 single-fold int8 experts, fit and score mutually exclusive within each outer complement. Every fitting source/score count for outer held groups is zero. 7,811 own-v13 strict rows excluding punctuation, 56,195–58,293 arcs per seed/fold. Two paired arc-model fits per fold; no new model training or held adjustment. Exact frozen T274 b18 and T323 quantized CNN32 outer held scores used unchanged. Strict count 8,445 no-mask rows, 7,513 source roots, 3,933 long wholly Thai raw-substring-OOV spans. T274 baseline Word TP/pred/gold and OOV counts exact. This is reuse of own-source grouped diagnostics, not independent benchmark evidence.

## Results

| Seed | b18 strict Word F1 (%) | Shape only (%) | Shape+CNN (%) | Context−base pp | Context−shape pp |
|---|---:|---:|---:|---:|---:|
|6101|89.072127|89.099102|89.133194|+0.061067|+0.034092|
|7103|89.197120|89.224691|89.294669|+0.097549|+0.069977|

| Seed | b18 long OOV (%) | Shape only (%) | Shape+CNN (%) | Context−base pp | Context−shape pp |
|---|---:|---:|---:|---:|---:|
|6101|57.818459|58.148996|58.326977|+0.508518|+0.177981|
|7103|56.292906|56.877702|57.538774|+1.245868|+0.661073|

Mean paired group-bootstrap 95% CI (10,000 resamples):
- Shape vs base: Word [−0.000279,+0.055589] pp; OOV [+0.189199,+0.738980] pp.
- Context vs base: Word [+0.043385,+0.113856] pp; OOV [+0.536238,+1.227390] pp.
- Context vs pure shape: Word [+0.025613,+0.078182] pp; OOV [+0.189968,+0.656548] pp.

Context provides positive incremental signal beyond the exact matched shape-only arm. However improvement is <0.1 pp each seed relative to base, so the predeclared practical accuracy target fails.

## Actual runtime prototype and limits

Implemented fixed CNN32 JS loader and forward (dequantize once from genuine T323 int8 tensor bytes and float scales) rather than estimating speed from precomputed output margins. Exact sampled end-to-end parity against NumPy held logits: 4,802 legal stable logits compared, max absolute difference 0.000007629; no finite/support mismatches; 200 full held raw text token sequences exactly equal between prototype and precomputed-logit inference. Cost: 100 deterministic own-train strict rows, 9 alternating paired warm repetitions per seed. Shape-only paired median ratios 1.2494/1.3417× baseline. CNN32 context+lattice ratios **9.9953/10.1772× baseline**, very clearly failing the ≤2× gate. This is the real JS research prototype CPU, not user-device timing or optimized int8 kernel performance.

Actual existing int8 expert arrays plus scales 20,349 bytes; Brotli CNN prototype source 780 bytes; Brotli lattice source 2,025 bytes; 39 FP32 arc coefficients and bias total 156 bytes. Previously roundtripped b18 rANS/runtime component sum plus these components approximately 85,267–85,581 bytes across six fold packages, not a complete deployed bundle. Size cap passes as component estimate only. No runtime promotion. The result suggests useful neural-exact-span information but the all-run CNN cost is not worth this small gain; independent validation required before any model transfer.

Reproduction: node fit.mjs, OPENBLAS_NUM_THREADS=1 python fit.py, python pack-cnn.py, node score.mjs, node cost.mjs, OPENBLAS_NUM_THREADS=1 python aggregate.py. Safe files: README.md, prereg.json, lattice.mjs, fit.mjs, fit.py, fit-data-aggregate.json, arc-model-aggregate.json, cnn32.mjs, pack-cnn.py, cnn-pack-aggregate.json, score.mjs, selection-aggregate.json, cost.mjs, cost-aggregate.json, aggregate.py and result-aggregate.json. Expert weights, private candidate matrices, held logits and group counts remain private. No official or retired/supplemental test data accessed; no repository or Pages changes.
