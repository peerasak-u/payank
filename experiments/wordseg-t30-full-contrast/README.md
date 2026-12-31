# Payank T30: structural contrast under expanded hard-only corpus

Follow-up to T29 with a broader hard-only natural pool. Full pinned hard corpus 36,799 rows; 1,131 removed because they contain any of 538 5-gram signatures of synthetic fit/held targets. Zero residual signature overlap in training; zero exact normalized independent natural fit/held overlap. 35,668 natural training rows remain. No pseudo or official benchmark data loaded for training. The old T26 natural family split is no longer an independent evaluation and is not reported.

Use the same 642 T29 audit-clean synthetic training rows (480 positives, 162 negative compositional lookalikes) and same synthetic fit 248/held 288. Positive target spellings had been checked absent pinned hard and pseudo texts in T29, not verified origins. Replay control consists of 642 reviewed/author rows sampled from the filtered natural pool with identical row weights and near-identical mean character length (23.03 replay vs 23.05 contrast). Train positions 1,362,773 natural + 9,315 replay or 9,063 contrast. Same 69-feature sparse INT8 table, seed, optimizer and five-epoch schedule as T29. Mask arm drops local identity features on 40% synthetic training rows only.

Selection uses independent natural fit 165 and synthetic fit only, with predeclared score 0.80*(0.5 independent Thai word micro F1 + 0.5 independent source macro F1) + 0.10 synthetic exact positive recall + 0.10 negative true-boundary recall. **Contrast69 was fit-selected.** Independent natural held 174 and reused synthetic family held are post-freeze audits; no optimization on official benchmark.

| Arm | Independent natural fit macro | Independent natural held macro | Independent held micro Word F1 | Held exact unknown /81 | Synthetic exact positive /160 | Synthetic negative boundary /128 |
|---|---:|---:|---:|---:|---:|---:|
| Matched replay69 | 86.81% | 89.31% | 87.37% | 23 | 51 | 113 |
| Contrast69 (fit winner) | 85.90% | 88.98% | 87.26% | 27 | 95 | 109 |
| Contrastmask69 | 85.99% | 88.61% | 86.89% | 26 | 100 | 108 |
| T25 strict reference | 88.22% | 90.50% | 88.47% | 19 | 32 | 117 |

"Unknown" above means absent as a gold token in the filtered T30 hard-only training pool, not necessarily absent from T25 training. Synthetic positives are fictional brand-like target strings representing five spelling-pattern classes, not real etymological labels. The synthetic held was previously used for T29 reporting, not T30 selection. The broader natural pool reduces the false-merge penalty compared with T29, but cue-supervision still incurs a small loss versus matched replay on broader held data. No arm improves on T25 in broad independent held segmentation, so no official evaluation or promotion.

All three standalone runtimes are approximately 1.106 MB raw, below 1,440,000 bytes. Run `node verify.mjs` to check exact package hashes, size and round-trip tests. No raw training/validation/benchmark rows, split target identities or test generation recipe included. Source scripts require authorized historic and privately generated inputs.
