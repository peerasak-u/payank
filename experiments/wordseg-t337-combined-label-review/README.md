# T337 — combined independently reviewed label patch (reject broad transfer)

Union frozen T303 v16 114 independently proposed SHORT corrections (from active label audit) and T336 Wiki random length-matched, blind, dual-reviewed 49 missing cuts. Exactly two overlapping position indices; all overlap index/row/fold/old/new fields match, no conflicts. Deduplicated union 161 unique positions (157 missing cuts added, 4 existing cuts removed). Source row and fold alignment independently recovered from the original trusted-position counts and row-fold mapping. Outer complement modified exactly 110/106/106 S labels (training rows only); original row order, all non-S columns, held rows and gold immutable. Original T274 b20 hard-label QAT p06, fixed scale .01432486979788792, four epochs, two seeds 6101/7103, threshold -.3, same optimizer/data order; all six fits completed. No new official or independently held data accessed and no evaluation-based patch selection.

| Seed | Original v13 Word F1 (%) | T303 v16 | T336 Wiki | Combined | Combined−base pp |
|---|---:|---:|---:|---:|---:|
|6101|89.748428|89.796018|89.783764|89.797743|+0.049314|
|7103|89.661561|89.732042|89.706035|89.703473|+0.041912|

| Seed | Original long OOV (%) | T303 v16 | T336 Wiki | Combined | Combined−base pp |
|---|---:|---:|---:|---:|---:|
|6101|59.801678|60.132215|59.801678|60.183066|+0.381388|
|7103|56.623443|56.598017|56.725146|56.521739|−0.101704|

Strict original-gold 8,445 zero-mask rows, 7,513 source-root groups, 3,933 wholly Thai long raw-substring-OOV spans. Exact baseline TP/pred/gold/OOV counts reproduce across this and both prior fixed single-patch experiments. Mean paired source-root bootstrap 95% CI (10,000 reps, fixed seed33701): Word F1 [−0.016479,+0.107449] pp; long OOV [−0.248832,+0.519517] pp. Gate FAILS both lower Word CI positive requirement and no >0.1pp OOV decline in each seed (seed7103 decline −0.101704 pp). Descriptive combined vs v16 Word differences +0.001725/−0.028569pp; vs Wiki +0.013979/−0.002561pp. The two independently verified small patch sets do not clearly accumulate in broad Word F1. This does not negate the value of individual human-reviewed label corrections, but no broad transfer or promotion follows from this experiment.

Reproduce: `python prepare.py`, `bash train-corrected.sh`, `node score.mjs`, `python aggregate.py`. Keep combined-corrections-private.json, fold matrices, weights, group counts private. Code/prereg and aggregate outputs are separate, no repo/Pages change, no official inference. Reused own-source grouped diagnostics only.
