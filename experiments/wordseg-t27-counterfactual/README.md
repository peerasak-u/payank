# Payank T27: matched counterfactual pseudoword training

Archived negative/mixed-result research pilot; **not promoted as a successor to T23 or T25**. No explicit dictionary; same strict T25 Payank phonological grammar and shape-only abbreviation classifier. One from-scratch 41-feature sparse INT8 encoder per arm.

## Fresh family split
T27 reserves a new 90/90 lexical target family partition with zero shared five-character signatures or excluded rows with T26. T26's entire excluded pool is also excluded from training. All 988 signatures absent from the 32,929 remaining original hard training rows. There are 103 fit/94 held reviewed/reference rows with 109/98 focal occurrences. This is a conservative surface-family proxy; it cannot prove complete morphological or semantic independence. Prior T25 had exposure to original hard rows, so its results on the fresh focal partition would be contaminated and are intentionally omitted.

## Matched augmentation
2,400 original reviewed-reference training sentences matched to 2,400 counterfactual sentences. Replace one or two syllables within a multi-syllable Thai token with donor syllables from reviewed train-only tokens; preserve character class shape, each syllable length, syllable offsets, total UTF-16 row length and legal boundary masks. Novel whole replacement surface absent from the original training text. Removed all candidates containing held family signatures. Augmentation has no real semantic guarantees or independent human labels; the word boundary label is a synthetic assumption.

The two augmented arms process 83,851 additional legal positions per epoch, identical row IDs, UTF-16 positions and binary labels; only feature content differs. Original control sees 1,219,437 legal positions per epoch; replay arm duplicates the original reviewed rows. Same seed, five maximum epochs, identical row ordering, source/review weights, hash-space and optimizer. Checkpoint / threshold selected only using fit objective (0.7 Thai-only word micro F1 + 0.3 focal exact-span recall, thresholds -1.5 to 3.0 by 0.25); freeze before evaluating held.

| Arm | Fit focal | Fresh held focal | Fresh held Thai-only F1 | Independent held full-text macro |
|---|---:|---:|---:|---:|
| Base no augmentation | 61/109 (55.96%) | 55/98 (56.12%) | 79.90% | 87.17% |
| Matched replay | 62/109 (56.88%) | 61/98 (62.24%) | 81.20% | 87.50% |
| Counterfactual pseudowords | 65/109 (59.63%) | 63/98 (64.29%) | 80.68% | 86.94% |

Pseudowords add 2 focal exact matches vs the matched replay control (+2.04 percentage points); paired family-block bootstrap percentile 95% interval [0, +5.05 pp] (exploratory, 90 families, 10,000 draws). Replay by itself already adds six hits compared with base; most gain therefore comes from replay exposure rather than novel surfaces. The modest pseudoword gain has a general quality cost: fresh held Thai-only F1 decreases 0.53 pp versus replay, and external held macro decreases 0.56 pp. External independent held exact unknown-token recall (relative to original hard train gold vocabulary) is 39/104 for pseudowords, 36/104 for replay, 31/104 for base, and 38/104 for T25 reference (this is not T25's actual training vocabulary). External T25 full-text macro 90.50% remains superior.

No arm meets the promotion bar. No official benchmark input or labels loaded for training or selection, and no official evaluation performed. Newly generated rows were not independently audited against official benchmark strings because the model was not promoted; any future official evaluation would require that audit after freezing. Every runtime is 1,103,719 bytes; exact Python-vs-JavaScript cuts on all 20,030 fit/held/independent positions per arm; score float differences <=9.54e-7. Full-text roundtrip and strict dictionary-free mixed-script/abbreviation processing verified via real JavaScript entrypoint.

The arms/ directories are standalone runtime and quantized weights. results/ includes aggregate metrics and frozen package hashes; reproduction/ provides source templates requiring original pinned corpus and original T25/T26 directory layout. No private corpus, raw pseudowords, lexical split target identities, predictions, or official benchmark text is included. The source is intended for methodological transparency, not self-contained reproduction without the original private training inputs.

Speed audit on the previously fixed 100-sentence (7,146-character) sample: three new Node processes, single pinned cloud CPU, seven warmed repeats each. Median of process medians: pseudoword package 56.426 ms vs T25 28.330 ms; per-sentence p95 0.835 vs 0.527 ms. The research runtime still computes 81 features even when a 41-feature arm consumes only the first 41, so this measures the archived implementation, not a lower bound or optimized model speed. Not a Mac result.
