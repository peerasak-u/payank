# Payank T29: family-disjoint structural contrast data for loan-like spellings

This post-T28 pilot tests whether a compact, non-dictionary encoder can generalize *orthographic structure*, not simply memorize specific names. Five artificial spelling families approximate English-, Japanese-, Mandarin-, French- and Khmer-presyllable-like patterns. These are fictional product/brand identities, not verified language-origin annotations. Negative examples are compositional noun-plus-modifier phrases, presented in the same family-specific sentence contexts; some are unusual but interpreted compositionally. Labels are AI-authored, not human gold.

## Controlled intervention
- Same T28 69-feature sparse INT8 encoder, grammar, 1M-table capacity, seed, optimizer and five-epoch schedule.
- Fixed T26 train-only pool excludes natural evaluation family signatures (33,992 rows). Additional 642 rows: 480 fictional positives, 162 compositional negatives; weighted equally by total class mass. Negative and positive families use distinct unseen target forms. Fit 248 rows, held 288 rows. There are 76/28/28 train/fit/held target families; full target identities absent the pinned hard and pseudo source texts. All target 5-char signatures disjoint across synthetic folds; no fit/held target signature observed anywhere in synthetic train. At least one novel 5-char signature per positive variant. T28 probe identities/signatures excluded.
- Replay comparator: 642 reviewed/author natural rows from the fixed train pool, paired by text length and exact row weights; mean char lengths 23.05 synthetic vs 23.11 replay. Train legal-boundary counts differ by 204 (natural+synthetic 1,282,004 vs natural+replay 1,282,208).
- Mask arm drops exact local lexical IDs on 40% of *synthetic* rows during training, retaining generic structural cues; natural rows never masked. Runtime uses all features.
- Both natural and synthetic fit choose checkpoint/threshold using predefined objective: 0.70*(0.7 natural Thai word micro F1+0.3 focal recall) + 0.15 synthetic positive exact span + 0.15 negative true-boundary recall. All arms frozen before held. Fit selected **contrast69**. No official benchmark inputs or labels loaded.

An initial experiment was superseded: 22 authored training rows shared 5-char anchors with three T26 natural evaluation families (two fit, one held). Removed them and their matched replay rows, reweighted both identically and reran **all arms without changing protocol**. Current natural-family anchor overlap is zero. Synthetic train text exact overlap with independent evaluation is also zero. The preliminary aggregate is kept under models/preliminary, explicitly invalid for natural-family comparison, not a promoted model or selection source.

## Results after the leakage correction

| Arm | Natural family held word F1 | Focal target exact recall (251) | Independent held macro by source (174) | Synthetic positive span (160) | Negative boundary (128) |
|---|---:|---:|---:|---:|---:|
| T28 reference | 80.84% | 114 | 87.27% | 73 | 101 |
| Matched replay | 80.57% | 90 | 87.16% | 49 | 115 |
| **Contrast** (fit winner) | 81.10% | 110 | 87.45% | 121 | 102 |
| Contrast + mask | 80.81% | 98 | 87.69% | 105 | 110 |
| T25 reference | not comparable | not comparable | **90.50%** | 32 | 117 |

Synthetic positive exact recall improves substantially over matched replay (30.6% → 75.6%), including Japanese-like 6→21/32, Mandarin-like 0→20/32, French-like 8→28/32, English-like 11→22/32, Khmer-presyllable-like 24→30/32. But the fit winner adds 13 negative-boundary misses vs replay. Masking trades some positive recall for fewer negative misses. Both contrast variants retain a broad deficit relative to T25; this is research evidence, not a new release. No official evaluation: do not compare these diagnostic scores with OpenThai Word F1.

## Runtime
Run `node verify.mjs`; all three standalone runtimes are around 1.106 MB raw, below 1,440,000 bytes, exact SHA-256 and lossless round-trip verified. No raw data, target identities, family split or benchmark rows are published. Archived scripts require authorized historical inputs and private generated diagnostics. The generator itself is omitted because its seed and component inventories reconstruct held examples. Future work: preserve the natural strong model by training it with this kind of contrastive supervision, including greater variety of genuine negative boundary examples and verified language-origin evidence if available; never use marker shapes as hard lexical boundaries.
