# Payank T35: directly learned structural Markov boundary features

Archived matched architecture pilot, **not promoted**. No dictionary, no benchmark input/labels in training or selection, no official score at archive time. A later [post-freeze OpenThai diagnostic](OFFICIAL_DIAGNOSTIC.md) confirms no promotion. T34 abstract positive-word Markov model gave strong matched candidate wordness signal but a posthoc decoder did not improve T25. T35 puts the structural evidence directly into a trainable sparse boundary encoder instead of a postprocessor.

## Matched design

Pinned T26 hard-only lexical-family partition, cap all 4,658 reviewed/reference training rows plus 10,000 deterministic source-proportional weak rows. Remove two weak rows contained in independent reference text (>=32 normalized chars); no affected T34 grammar-source reviewed rows. All target-family signatures absent from the 14,658-row selected train pool. The frozen T34 positive grammar was learned from the same 4,658 reviewed train rows; supervised stacked grammar features on those rows can be optimistic. The held surface families, independent fit/held texts, and pseudo/official inputs are excluded. T26 family fit/held 238/241; separate independent natural fit/held 165/174.

Three from-scratch INT8 sparse encoders, identical core 539,709 active legal positions, 236,797 syllable junctions, same fixed source/review weighting, seed, five maximum epochs, optimizer, 1 MiB weight array:
- Base: legacy 41 hashed phonological/orthographic features.
- Geometry: 65 features, add 8 fixed slots per available 1+1, 2+1, 1+2 adjacent Payank syllable spans. Includes availability and span geometry, no learned sequence scores.
- Grammar: matched 65 features, identical first 4 added span geometry slots per variant; replace last 4 with quantized T34 positive-word grammar evidence (whole raw log likelihood minus constituent raw likelihoods minus fixed T34 fit-only penalty 0.5207185539), sign and score/geometry cross-bands. Uses abstract role/group sequences and packed FP16 count table, no original word spelling feature or persistent inference lookup. Interior positions receive same unavailable structural slots; candidate max span length 20.

Same natural fit-only selection objective (0.5 Thai word micro + 0.5 source macro), thresholds -1.5..1.5 by 0.25; all checkpoints frozen before natural held and family diagnostics. Family fit not used for encoder selection (prior fixed T34 grammar penalty did use T26 family fit). T25 reference broad only; family OOV comparison invalid because T25 saw original hard corpus family rows.

## Results

| Arm | Independent full-text macro fit / held | Family held full-text macro | Family focal exact /251 | Runtime bytes |
|---|---:|---:|---:|---:|
| Base41 | 86.87% / 88.16% | 79.87% | 67 (26.69%) | 1,111,417 |
| Geometry65 (fit winner) | 87.06% / 87.65% | 79.99% | 82 (32.67%) | 1,111,421 |
| Grammar65 | 86.21% / 88.33% | 81.37% | 99 (39.44%) | 1,261,824 |
| T25 reference | 88.22% / 90.50% | n/a | n/a | 1,252,981 |

Grammar evidence appears useful for some focal family words, but selected grammar threshold 1.0 versus geometry 0.5 and base 0.25. Family held Thai-only word F1 grammar 78.46% versus geometry 78.49%; extra cuts 599→515 and missing cuts 121→197. Threshold-free held junction cut AUC grammar .96488 versus geometry .96813; independent held junction .97702 versus .97893. Thus focal recall gain is at least partly a cut-to-merge tradeoff, not improved threshold-free boundary discrimination. Broad fit declines, so no promotion. All 31,079/31,079 Python/JavaScript decision positions match per arm; max score delta 9.54e-7; full-text roundtrip via actual runtime and strict learned abbreviation postprocessing checked.

Warm speed on pinned same cloud CPU, 100 sentences / 7146 characters, 3 new Node processes and 7 warmed repeats each: base 29.277 ms /100, geometry 32.116, grammar 257.142, T25 31.055. Per-sentence p95 0.632 / 0.614 / 4.612 / 0.645 ms. Current grammar encoder ~8.3× slower than T25. Timing excludes cold initialization, not Mac. All remain below strict 1.44MB cap.

## Known frozen spelling-frame defect

Independent review found T34's vowel abstraction uses unanchored regex /เอา/ before the back-vowel branch, so Payank parser frame เอาะ is incorrectly emitted as V_AU instead of a short back vowel. T35 deliberately uses the same frozen T34 grammar and mapping to preserve reproducible results. No change, retraining or claim of metric impact. The separately supplied future-vowel-frame-regression.mjs reproduces the known distinction failure on generic examples and specifies intended exact frame mapping for a later refit (เอาะ→V_BACK_SHORT, เอา→V_AU). It is not deployed. Aggregate scope counts are diagnostic only.

arms/ includes each standalone runtime and weights; results/ aggregate metrics and frozen hashes; reproduction/ source requiring original private pinned T26/T34 inputs and prior layout. No raw corpus, lexical identities, held/official prediction rows, or exact-word dictionary is shipped.
