# T31 T26 criterion backbone + retrained residual experts (experimental)

An independent retraining of T23's soft residual experts/router on the T26 hard-only source-criterion shared backbone. No old residual tables reused. New 4×32K int8 expert weights and 4×4K int8 router weights start from zero, six epochs with original T23 C++ trainer, optimizer, seed and per-row weights. Training uses exactly the previous 4,099 reviewed/curated rows and 133,123 active positions from pinned T23 hard training; category counts and reserved-family metadata hash match the previous lane. No pseudo labels were used. The 16 excluded authored families (59 rows) were not used by the new residuals but **already seen by T26's shared backbone**, so their statistics are residual-only diagnostics, not an independent whole-model test.

Keep the strict T25 shape-only abbreviation model and Payank grammar, with no literal word/abbreviation lookup. Shared sparse features can still remember patterns. Fit uses the same residual multiplier grid and threshold offsets relative to the frozen base decision threshold. Candidate lambda .75, threshold .25 selected by independent fit (165), with no official tuning; independent held (174) checked afterward.

| Metric | T26 shared control | T31 retrained residual experts |
|---|---:|---:|
| Independent fit macro Word F1 | 89.3847 | 89.4781 |
| Independent fit micro Word F1 | 88.9282 | 89.2297 |
| Independent held macro Word F1 | 91.3080 | 91.0558 |
| Independent held micro Word F1 | 89.7922 | 89.6761 |
| Held extra / missing cuts | 94 / 31 | 85 / 40 |
| Held absent Thai spans | 14/31 | 16/31 |
| Held substring-only spans | 10/46 | 12/46 |
| Held seen spans | 1213/1294 | 1199/1294 |
| Standalone runtime bytes | 1,102,363 | 1,252,477 |

Fit gain is tiny and held slightly worse; an improvement in rare-span recall is offset by seen-span losses. No severe held macro/micro regression (>0.5pp), so the frozen candidate proceeds to official evaluation under the prespecified rule, not as an already-proven improvement. Held rare-span samples are small and not lexical-family-held. Exact normalized and contained (>=32 chars) official-row overlap audit across all 36,799 hard rows and 339 independent development rows: zero.

Frozen official Word F1 **79.5080653214%**, boundary F1 90.1550741131%, all 40,073 rows / 7 sets. Not promoted: below T26 shared control's prior official 80.1186% and earlier T23/T25. No official-informed tuning.

Warmed 100-sentence serial median 26.561 ms expert vs T26 shared control 22.246 ms and T25 strict 28.715 ms; same pinned cloud CPU0, 3 fresh Node processes ×7 warmed repeats, excludes initialization; not a Mac comparison.

Import `tokenize` from `./package/node-loader.mjs`. Matched frozen T26 shared control: `./control-package/node-loader.mjs`. Run `node verify.mjs` for file hashes, byte cap and lossless round-trip. Only code, weights, and aggregate metrics are supplied; no datasets or raw diagnostic/prediction rows.
