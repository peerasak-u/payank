# T303 — v16 cumulative target correction ablation

Predeclared comparison of the 114 independently proposed SHORT target corrections (T298/T300/T301) with the existing T274 b20 hard-label baseline. Three immutable grouped outer folds and both predefined seeds (6101/7103), 4 epochs, threshold -0.3, same quantized sparse student objective as T300. Train folds receive only their permitted training label corrections (78/78/72); held-out gold remains original v13. All other training columns are byte-identical. The review corrections concern only training data; this analysis does not read or use official OpenThai test data or scores.

8,445 unmasked rows and 7,513 source-root clusters; 3,933 long raw-substring-OOV Thai words.

| Metric | Seed | v13 baseline | v16 corrections | Delta (pp) |
|---|---:|---:|---:|---:|
| Strict Word F1 | 6101 | 89.7484% | 89.7960% | +0.04759 |
| Strict Word F1 | 7103 | 89.6616% | 89.7320% | +0.07048 |
| Long raw OOV recall | 6101 | 59.8017% | 60.1322% | +0.33054 |
| Long raw OOV recall | 7103 | 56.6234% | 56.5980% | -0.02543 |

Mean paired cluster bootstraps (10,000 resamples, fixed seed): strict Word F1 delta 95% CI [-0.00055, +0.11909] pp; long raw OOV recall delta 95% CI [-0.23384, +0.53370] pp. Both Word F1 point estimates improve and OOV meets the tolerance, but the Word F1 CI just crosses zero; the predeclared gate FAILS. No automatic transfer or public checkpoint promotion. These are grouped training-only diagnostics, not official benchmark results, and are not independent confirmation of broad quality.

Files ending in -private or training artifacts contain private source/label/prediction information and must not be published. Public-safe prereg, scripts, and aggregate results are separate; any publication must be done by the parent.
