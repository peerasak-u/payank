# T315 learned exact-word span lattice — long OOV improves, broad gate fails

This is not T284's heuristic independent-cut MBR or T285's two-adjacent-token merge tree. T315 is a supervised exact-word arc model over a sparse legal lattice. It trains one discriminative probability per prospective word, then computes a globally consistent path by dynamic programming. It can add or remove weak cuts and uses no literal lexical identities. Inputs: 30 features comprising length and length buckets, abstract counts of consonants, preposed vowels, other vowels, tones, silent marks, consonant clustering, coda-like ending, vowel nucleus count proxy (not an exact syllable count), and sparse boundary/interior margin geometry. 30 FP32 coefficients and one bias = 124 bytes.

The graph preserves all baseline arcs, adds at most one highest-scoring interior legal node per baseline token if within 1.2 signed-logit units of cut threshold, permits skipping at most one weak baseline cut within 1.2 signed-logit units, has ≤4 outgoing arcs per node, and bounds nonbaseline arc length to 24 UTF-16 units. The DP objective is additive sigmoid(learned exact-span logit) minus 0.45 per span. Ties prefer baseline arcs. Nonlegal gaps are never modified; rows with dot/ฯ use unchanged sparse output to avoid abbreviation behavior interference. Mixed-script handling, grammar and other postprocessing remain unchanged.

## Nested protocol

Each of six separate fits (two seeds, three held outer folds) uses only the complement of that outer fold. Reuse T308 single-fold hard-S b20 sparse models for calibration: fit on one complement fold, score the other, and vice versa. No outer examples in fit models, arc training features or labels. Arc labels are exact source gold span matches (not word identities); use only 7,811 strict no-mask own-v13 rows without dot/ฯ. Fits have 56,100–58,057 candidate arcs; L2 logistic (C=.1) uses fixed bounded features; coefficients cast to FP32 before held inference. T278 weighted baseline outer models are frozen and reused. Strict actual whole-token scoring on 8,445 held zero-mask rows, 7,513 source groups, 3,933 gold wholly Thai long raw-substring-OOV spans; original T278 baseline counts exactly reproduced. No official/retired/supplemental data or score use.

## Results

| Seed | T278 strict Word F1 (%) | Learned lattice (%) | Word delta pp | Long raw-OOV recall (%) baseline → lattice | OOV delta pp |
|---|---:|---:|---:|---:|---:|
|6101|89.726579|89.711347|−0.015232|57.106534→57.767607|+0.661073|
|7103|89.653031|89.717369|+0.064338|56.191203→58.098144|+1.906941|

Mean paired group-bootstrap 95% CI (10,000 replicates): Word F1 [−0.013995,+0.063209] pp and long raw-OOV [+0.887197,+1.678780] pp. Changes occur on all three folds for both seeds, unlike T285's concentration in one fold. 226/260 changed held rows; 70/11 added and 167/267 removed cuts. The small exact-span learned objective improves long OOV at roughly unchanged overall F1, but **fails the predeclared broad-gain gate** (each seed must improve ≥0.1 pp and mean-word CI lower >0).

Measured in one warm Node CPU experiment, 100 deterministic own-train sample rows, 15 alternating pairs: baseline median 32.98/33.46ms vs candidate 43.43/44.64ms; paired median ratios 1.3105/1.3880 (<2.0 cap). Incremental module Brotli-compressed bytes and FP32 weight bytes recorded in speed-aggregate.json; ≤5,000-byte incremental cap passes. This is not production device or full-package parity, nor independent evidence of generalization. Do not release or automatically transfer under this gate.

Public evidence: README.md, prereg.json, lattice.mjs, fit.mjs, fit.py, score.mjs, aggregate.py, fit-data-aggregate.json, arc-model-aggregate.json, selection-aggregate.json, speed-aggregate.json, result-aggregate.json. Prior T308 fold checkpoints and shared runtime adapter required for reproduction. Raw arc-label rows and held group-counts data stay private.
