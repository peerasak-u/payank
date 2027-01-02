# T321 protected abstract-shape residual — reject

T321 retains byte-identical T274 b20 hard sparse checkpoints and adds a bounded 2,048-bin residual on only abstract orthographic slot indices 41–60. These slots contain character-class runs, consonant/vowel/mark patterns and syllable/position shape; no literal feature indices 0–40 or higher context slots, no dictionary. All 6,583,780 slot values (329,189 legal gaps ×20) reproduced byte-for-byte by shape-only extractor against the original feature generator during own-source replay; all 208 previously accepted T314 independent blind SHORT targets matched original training feature rows and accepted labels. Own training folds and labels reconstructed and verified unchanged.

For each of 2 seeds and 3 outer folds, use unchanged sparse expert fitted only to outer complement, and T314 accepted new source positions selected for that fold without held data. Fixed eligibility |signed base margin|≤.75. Desired target signed margin ±.35, target residual clipped ±.75. Match each eligible new source position to distinct old uncertain same-complement position by exact S target, baseline prediction sign, and abs-margin bin ≤.375 or (.375,.75]. No shortages: seed6101 matched 32/40/46; seed7103 38/35/45. Remaining old uncertain complement positions (2,001–2,161 per fit) common zero-residual rehearsal. Solve fixed ridge objective mean(active target error²) + 5*mean(rehearsal residual²) + .01*sum(coef²) by LSQR, every slot contributes additive coefficient /sqrt(20). Quantize to symmetric int8 plus FP32 scale before held scoring. Actual 2,052 bytes per bank. Same unchanged base and gate for new vs matched-repeat residual.

Inference adds only within fixed gate and clips ±.75. All held boundary edits inside gate/clamp and every tokenization reconstructs text exactly. Zero residual reproduces 21,396 held raw text tokenizations (10,698 rows ×2 seeds) against original baseline, exact strict T274 scores/counts. Strict 8,445 zero-mask rows, 7,513 groups, 3,933 long wholly Thai raw-substring-OOV spans. No official, retired or supplemental corpus data used; reused own-source OOF only.

| Seed | Base Word F1 (%) | Repeat (%) | New (%) | New−repeat pp | New−base pp |
|---|---:|---:|---:|---:|---:|
|6101|89.748428|89.727923|89.712257|−0.015666|−0.036172|
|7103|89.661561|89.699984|89.672747|−0.027237|+0.011185|

| Seed | Base long OOV (%) | Repeat (%) | New (%) | New−repeat pp | New−base pp |
|---|---:|---:|---:|---:|---:|
|6101|59.801678|59.344012|59.547419|+0.203407|−0.254259|
|7103|56.623443|56.648869|56.877702|+0.228833|+0.254259|

Mean paired group bootstrap 95% CI:
- New vs repeat Word [−0.057097,+0.014290] pp, OOV [−0.026627,+0.468793] pp.
- New vs base Word [−0.043310,+0.017834] pp, OOV [−0.230182,+0.234438] pp.

Predeclared broad gain fails. Residual is small and constrained by exact baseline, but limited new target counts/shared abstract shape slots do not establish improvement over same-label, same-sign and margin-matched repetition. Warm Node CPU100 15 alternating pairs, baseline 23.40/23.60ms vs new 34.88/34.13ms, paired ratios 1.498/1.390 (<2x). Size cap passes (2,052 bytes int8+FP32 scale plus Brotli-compressed shape module, see speed-aggregate.json; not integrated runtime). No release or full transfer.

Safe reproduction: README.md, prereg.json, shape.mjs, extract.mjs, extract-aggregate.json, fit.py, fit-aggregate.json, score.mjs, selection-aggregate.json, speed-aggregate.json, aggregate.py, result-aggregate.json. Private source/shape matrices, residual checkpoints, predictions/group counts and T314 target/review maps remain private.
