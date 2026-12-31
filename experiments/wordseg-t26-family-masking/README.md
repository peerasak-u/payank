# Payank T26: strict dictionary-free lexical-family generalization pilot

This is an archived controlled pilot, **not a successor to T23/T25**.

One from-scratch sparse INT8 encoder per arm, no explicit dictionary; identical T25 shape-only abbreviation postprocessing and strict Payank syllable grammar (empty spelling/context prior stubs). The arms differ in features and lexical masking, not corpus or optimizer budget. Unlike T23/T25, these research arms have no distilled soft targets and intentionally exclude many known words; cross-model metrics on the fresh family partition are not valid for T23/T25 because those earlier versions saw the original training rows.

The hard corpus is the pinned, previously benchmark-overlap-audited T23 training-only corpus. The family split selects 180 reviewed/reference target identities (90 fit, 90 held); removes every training row containing ANY target five-character contiguous signature; all 543 signatures absent from 33,992 training rows. 2,807 rows excluded total, 238 fit and 241 held rows. 248 and 251 gold focal occurrences. This is a conservative local surface-family proxy, not complete morphological/semantic family separation or human gold. Hashes and aggregate counts are published rather than raw examples or target identities.

Train each arm 5 epochs using the same 1,272,941 active boundary positions, source/review-weighting and deterministic ordering. Select checkpoint/threshold strictly on fit: 0.7 Thai-only word micro F1 + 0.3 focal exact-span recall. Lexical mask drops higher-order local lexical features at all positions in 45% of selected training rows (new row mask each epoch); preserves nearby single/bigram inputs and shape/distant features. At inference all features are available. All arms chosen at fit threshold +1.25, the upper edge of the specified grid; future studies should independently test broader calibration. Held results are not used to choose a replacement.

| Arm | Fit focal | Held focal | Held Thai-only Word F1 | Independent held full-text macro | Runtime bytes |
|---|---:|---:|---:|---:|---:|
| Legacy 41 | 102/248 (41.13%) | 115/251 (45.82%) | 78.71% | 87.13% | 1,103,720 |
| Shape/context 81 | 118/248 (47.58%) | 97/251 (38.65%) | 77.53% | 87.53% | 1,103,720 |
| 81 + mask45 | 112/248 (45.16%) | 109/251 (43.43%) | 77.34% | 85.72% | 1,103,721 |

Shape/context improves fit but overfits families. Masking recovers 12 held focal hits relative to full81, but remains worse than base41. Independent 174 held rows: T25 macro 90.50%, higher than all arms. Across the three pilot runtime packages, Python-vs-JavaScript boundary decisions agree exactly on all 31,079 positions (per arm, fit/held/independent 339); maximum float score difference 9.54e-7. Full-text mixed/abbreviation postprocessing and lossless roundtrip verified through actual JavaScript entrypoints. No official benchmark score: fit winner did not generalize, so no arm promoted.

The arms/ directories contain each standalone runtime with quantized weights. results/ contains aggregate metrics and frozen package SHA256 manifests; reproduction/ contains the training/split/evaluation source, requiring locally supplied original pinned training data and the T25 package directory layout; no private corpus is shipped. The experimental source is provided for methodological transparency, not as a self-contained training dataset. No official test input/labels used in training or selection.
