# T30 teacher-only cross-fit weak-label denoising (experimental; not promoted)

Two folds of pinned T23 hard-only training data were split by union-find components joining normalized NFC whitespace-free source text and known family/familyId/document/session/wiki IDs. There are 36,799 rows and 35,376 components, folds 18,526 and 18,273 rows. Each teacher is trained only on the opposite fold with T26's source-specific head objective and fold-local weighting. Its shared canonical score, without private source hints, predicts every held training boundary exactly once. This is a source-row/family leakage control, not a lexical-family/OOV holdout.

Preselected conservative directional rule: only unreviewed/unverified weak cuts with logit margin at least 3 are changed. Wiki/Tatoeba/TALPCo cut-to-join; syntheticNER join-to-cut, motivated by earlier observed source direction. 8,899 of 1,376,731 active training boundaries changed (8,318 cut-to-join, 581 join-to-cut); 192,641 protected positions untouched. These are teacher-based weak-label replacements, **not confirmed gold corrections**.

Both canonical-only students use identical data, original sample weights, shared 1M sparse int8 features, seed, optimizer and eight epochs; only targets differ. Neither student has private source heads. The control reproduced T26 hard-control weights byte-for-byte (SHA-256 b625db0b5377fc89d75caeb848d766ee2ad6a9b5731999bab8169dc796cba050).

| Metric | Original-label control | Denoised labels |
|---|---:|---:|
| Independent fit (165) macro Word F1 | 87.928 | 87.869 |
| Independent held (174) macro Word F1 | 89.758 | 90.004 |
| Held micro Word F1 | 87.707 | 88.079 |
| Held extra / missing cuts | 112 / 43 | 108 / 44 |
| Held absent spans | 9/31 | 11/31 |
| Held substring-only spans | 4/46 | 5/46 |
| Held seen spans | 1198/1294 | 1198/1294 |
| Standalone runtime bytes | 1,102,356 | 1,102,367 |

Thresholds and model selection use independent fit only; held and lexical coverage checked after freeze. **Fit selects control; no official benchmark run, no promotion.** The held gain is small and not evidence to override fit selection. The source-head training objective itself in T26 showed much larger gains than hard target replacement, suggesting label correction loses information from ambiguous or inconsistent weak labels. Lexical coverage is small and approximate (not a family-held benchmark).

Runtime inherits strict T25 shape-only abbreviation classifier and Payank grammar. No explicit lexical/abbreviation dictionary; hashed features can still memorize patterns. The denoised arm is retained as `package/node-loader.mjs`, matched original-label control as `control-package/node-loader.mjs`; neither is an accuracy champion. Run `node verify.mjs` to check both package hashes, size caps, and lossless round-trip. The historical internal filename `criterion-head` in training/evaluation outputs means the cross-fit-denoised student, not a source-head inference model.
