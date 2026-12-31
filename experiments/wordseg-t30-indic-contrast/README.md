# T30: direct same-grapheme boundary contrasts (preliminary)
A controlled experiment responding to the native/Indic pattern hypothesis. Orthographic pair cues are not verified etymology labels. The same grapheme transition may occur **inside one word** and **across two grammatical words**. Learning a direct distinction is preferable to making a hard join rule.

## Dataset integrity and limitations
- 72 carefully screened train examples / 20 paired families (37 joins, 35 cuts), 11 fit examples / 3 families, 32 held examples / 9 families. Each family pairs the identical specific grapheme pair with one or more natural contexts requiring a join and one or more requiring a cut. The held positive terms are real words, including literary/Buddhist terminology; some are necessarily metalinguistic contexts because truly novel intact Indic forms are rare.
- Focal cue labels only are used for training. Surrounding span/context is supplied for the encoder; no unverified labels at other sentence boundaries. A potentially compound-like term is evaluated at cue level only, not forced into whole-word exact-span scoring. Uncertain rare forms and ambiguous auxiliary/compound constructions were removed.
- For a novel positive target, every contiguous 5-code-unit signature (or full word if shorter) is absent from pinned hard/pseudo data. For a cross-word negative, a selected five-code-unit target window straddling the cut is absent; constituent words may legitimately have appeared before. Fit/held target signatures are also absent from all other authored folds. The term "family" means independently reserved lexical focus word and negative signatures, not a comprehensive morphological-root or etymological genealogy. Exact same cue pairs are intentionally reused across families.
- Audited 36,799 hard +3,177 pseudo rows, 642 previous loan augmentation rows, four prior reserved family partitions, previous loan-contrast fit/held target signatures, and normalized exact text against the existing natural 339 diagnostics. Zero violations. One earlier incomplete audit was caught before opening held results, reauthored and reran; superseded weights/results are not promoted.
- Dataset is **small AI-authored/reviewed diagnostic**, not a human-validated gold corpus. Fit contrast is too small for selection; no official test inputs or labels used.

Reference vocabulary checked against Thai learning resources and the Buddhist dictionary by P. A. Payutto, including [Pali consonant-pair teaching notes](https://dltv.ac.th/utils/files/download/69336), [Buddhist terminology](https://book.watnyanaves.net/dictionary/display/1742), [restlessness and mental factors](https://book.watnyanaves.net/dictionary/display/4483), [conducive settings](https://book.watnyanaves.net/dictionary/display/5086), and [monastic mat usage (Fine Arts Department)](https://www.finearts.go.th/storage/contents/2021/09/file/WFFsrm8pqYUIP5MQINrPaL36sEXxVZ2oSO0N5Dof.pdf). No source sentences copied; only vocabulary/orthographic cues verified. Raw authored sentences, focus identities, private split scripts and replay rows excluded from public files.

## Matched experiment
The same Indic81 sparse encoder, pinned hard training and source weights, same seed, 5 epochs, same sample counts and extra sample weight (64 repetitions of each matched focal position / epoch, 1.5 weight). 62 of 72 authored train examples matched to eligible reviewed hard positions with exact same pair and cue label (27 cut, 35 join); 10 without valid replay positions omitted on all arms. Replay candidate texts are screened against prior diagnostic signatures. Three arms:
1. Matched replay: selected hard training focal positions.
2. Contrast augmentation: new authored focal positions with identical cue/label distribution.
3. Contrast + localized 45% lexical-feature masking of extra focal samples only.

Natural independent 165 fit rows determine epoch and threshold per arm (macro by source, micro tie-break; Thai spans for selection). All contrast fit/held scores and natural held 174 results opened only after freezing the arms. Standalone JS runtime is verified for SHA-256, size cap and lossless output. No new official benchmark scoring, no automatic promotion.

## Results (frozen, post-selection)
| Metric | Matched replay | Contrast | Contrast + mask45 | T25 strict reference |
|---|---:|---:|---:|---:|
| Natural fit full-text source macro | 87.466% | 87.466% | 87.403% | 88.220% |
| Natural held source macro | 89.302% | 89.266% | 89.266% | 90.501% |
| Held correct join cue | 12/18 | 12/18 | 13/18 | 11/18 |
| Held correct cut cue | 12/14 | 13/14 | 13/14 | 12/14 |
| Balanced held cue accuracy | 76.19% | 79.76% | 82.54% | 73.41% |
| Held paired families all cues correct | 4/9 | 5/9 | 5/9 | 4/9 |
| Held exact join span (eligible) | 8/16 | 8/16 | 9/16 | 9/16 |
| Held exact two cut spans (eligible) | 8/13 | 9/13 | 9/13 | 10/13 |
| Runtime bytes | 1,106,721 | 1,106,720 | 1,106,720 | 1,252,981 |

Focal false merges at the 14 true cuts: 2 in replay vs 1 in both contrast arms. The 1–2 corrected cues are encouraging evidence specific to the authored diagnostic, not statistically strong and not a general improvement. Full natural held score slightly declines and remains below T25. On the pre-registered natural fit metric, matched replay and contrast tied; masking slightly trails, so selecting mask based on this held diagnostic would be inappropriate. Preserve all as rejected/experimental controls, no architecture promotion or official benchmark evaluation.

The preceding T28/T29 study found no special Indic benefit from adding structural features by themselves. Directly matched positive/negative cue training may be a better targeted direction than a hard rule, but higher-quality, much larger family-held natural data is needed before claiming robustness. Do not use this tiny held set for later training or tuning.
