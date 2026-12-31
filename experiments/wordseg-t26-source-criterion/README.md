# T26 source-criterion training (experimental)

A compact strict dictionary-free word-boundary model trained with source-specific heads. Thai syllable grammar and 41 hashed sparse features are unchanged; four 32K heads are training-only inputs for unreviewed weak-source rows and are removed entirely at inference. Canonical reviewed/authored/verified positions use the shared table alone. The standalone runtime includes the T25 shape-only abbreviation classifier, not a lookup list. Hash features may still memorize text.

## Matched control experiments

| Hard training pool | Control fit/held macro F1 | Criterion fit/held macro F1 |
|---|---:|---:|
| All trusted + weak fold 0 (422,533 positions) | 88.609 / 90.031 | 89.261 / 90.450 |
| All trusted + weak fold 1, new seed | 87.730 / 90.171 | 89.135 / 90.718 |
| All 36,799 hard rows (1,376,731 positions) | 87.928 / 89.758 | 89.385 / 91.308 |

Same data, feature set, source weighting, optimizer, eight epochs and seed per pair. Only the criterion arm has additional training-only head features. Thresholds and arm choices are selected on pinned independent fit 165; held 174 are reported after freeze. Replication and full-scale confirm the signal on the same development split, not independent new human-gold tests.

Full held exact Thai spans absent from all pinned hard training text: 9/31 to 14/31; substring-only 4/46 to 10/46. These groups are small and not a lexical-family holdout. Seen gold spans 1198/1294 to 1213/1294. Weak annotations show source-specific split/join disagreement in matched local contexts, not necessarily incorrect annotations (distant context can differ). Paired morphological vs word boundaries disagree at 1,048 internal positions across 1,234 ranges.

## Frozen full criterion standalone runtime

- Word F1 80.1185576894%; boundary F1 90.4568279418% on 40,073 official OpenThai rows (all seven sets). Not an accuracy champion: below T23 and strict T25.
- **1,102,363 runtime bytes**, 337,637 below the floppy cap. Matched control 1,102,356 bytes; no official score.
- Warmed 100-sentence serial median 19.558 ms vs strict T25 27.894 ms, same pinned cloud CPU, three fresh Node processes and seven warm repeats per process; no initialization. Control 21.301 ms. No claim this is Mac performance.
- Exact NFC whitespace-normalized and contained (>=32 characters) official-row leakage audits on all 36,799 hard rows and 339 fit/held rows: zero. No pseudo or official benchmark input used in training/selection.

Import `tokenize` from `./package/node-loader.mjs`. The matched control is `./control-package/node-loader.mjs`. Run `node verify.mjs` to verify both package hashes, size cap, and lossless round-trip. Only code, model weights, and aggregate reports are supplied; datasets and raw evaluation rows are excluded.
