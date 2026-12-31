# T27 mixed-distillation source-criterion experiment

Follow-up to T26 hard-only criterion experiment. The B31 pseudo teacher-target pipeline is fixed: 36,799 pinned hard rows, 3,177 independently vetted pseudo rows, 241,031 active pseudo gates with 1,028 verified hard overrides, eight epochs, original sample weights, seed and optimizer. Fractional pseudo labels are implemented with matched weighted positive and negative repeated CSR rows. Only the criterion arm adds four training-only 32K source heads to weak hard positions, same feature/amplitude configuration as T26. Reviewed, verified, and pseudo positions never receive source hints. The heads are discarded in canonical inference.

The matched control reproduced prior B31 int8 weights byte-for-byte (SHA-256 3dbc67ee32aac2bbbc03de098a785aef70f7f99b2d413dcceb799d29a7134ada). Both arms use the same strict T25 shape-only abbreviation classifier.

| Metric | Matched B31 control | Mixed criterion |
|---|---:|---:|
| Independent fit (165) macro Word F1 | 87.798 | 89.597 |
| Independent held (174) macro Word F1 | 89.696 | 90.909 |
| Held micro Word F1 | 88.032 | 89.518 |
| Held exact sentence count | 97 | 105 |
| Held extra / missed cuts | 90 / 56 | 96 / 34 |
| Held absent Thai gold span recall | 13/31 | 15/31 |
| Held substring-only gold span recall | 10/46 | 11/46 |
| Held seen gold span recall | 1177/1294 | 1208/1294 |
| Standalone runtime bytes | 1,102,357 | 1,102,365 |

Thresholds and candidate choice use fit only; held checked after freeze. OOV evidence is small and not lexical-family-held. Post-freeze audit checked exact normalized and contained full official rows (>=32 chars) across all 36,799 hard +3,177 vetted pseudo +339 independent development rows against 40,073 official inputs: zero matches. No official benchmark input used in training/selection. Both runtimes have no explicit word/abbreviation dictionary; learned hashed features can still memorize patterns.

Frozen official result: Word F1 **79.7379034844%**, boundary F1 90.2622808797% on all 40,073 rows / seven sets. Not promoted: below hard-only T26 (80.1186%) and earlier T23/T25, despite independent fit gains. Matched control has no new official score.

Warmed 100-sentence serial median 20.825 ms; hard-only T26 21.541 ms; matched mixed control 23.491 ms. Same pinned cloud CPU0, three fresh processes × seven warm repeats each; excludes initialization. Not a Mac comparison.

Import `tokenize` from `./package/node-loader.mjs`. The matched control is `./control-package/node-loader.mjs`. Run `node verify.mjs` to verify both hashes, byte caps, and lossless round-trip. Only code, model weights and aggregate reports are supplied; datasets and raw evaluation rows are excluded.
