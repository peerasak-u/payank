# T29: marker-stratified native/Indic cue follow-up
Controlled hard-only retraining of the same T28 feature hypothesis. No benchmark data or labels loaded. No official score or production promotion. These are orthographic cue groups, **not verified etymology classes**.

## Split
Fresh 31,720 train rows, 142 fit, 171 held. Reserve 120 marker-carrying target families (40 Pali-compatible-only, 40 learned-marker-only, 40 both), plus 106 marker-free controls matched to the marker target's UTF-16 length and representative source. 114/112 fit/held target families, 153/181 focal occurrences. All 784 five-character signatures absent from training and disjoint from earlier T26/T28 signatures. Broader singleton/length-5 reviewed target candidates permit the focused split. No gold focal row belongs to another reserved family's excluded rows. Some discarded training rows can cover more than one family; no fit/held focal row leakage.

Same 41-feature base and 81-feature native/Indic augmented encoder, identical source weighting and 5-epoch budget. Threshold and epoch picked separately on fit using 0.7 Thai micro F1 + 0.3 focal exact recall. Base narrowly won this fit criterion (0.7100 vs 0.7076). Held was opened only after freezing both candidates. The training extractor fast path is compared exactly with the original shipped runtime. Standalone runtime hash and lossless output checks passed for all fit/held/external rows.

## Held results
| Metric | Base41 | Indic81 |
|---|---:|---:|
| Held full-text micro F1 | 83.07% | 83.39% |
| Held focal recall | 78/181 (43.09%) | 91/181 (50.28%) |
| External existing held source macro (174 rows) | 86.20% | 85.50% |
| Packaged runtime bytes | 1,106,720 | 1,106,719 |

External existing T25 reference held macro 90.50%. No comparable T25 focal benchmark on this split because prior T25 saw the freshly held families in earlier hard training data.

The gain of +13 focal matches is **entirely accounted for by marker-free forms**:
| Shape proxy | Focal count | Base41 | Indic81 |
|---|---:|---:|---:|
| Marker-free | 76 | 22 | 35 |
| Pali-compatible pair only | 33 | 17 | 16 |
| Learned marker only | 42 | 21 | 25 |
| Both | 30 | 18 | 15 |

52 held matched family pairs (exact representative source & UTF-16 length):
- 96 marker occurrences, exact 52→54; family-mean exact recall **62.37→59.73%**.
- 76 marker-free control occurrences, exact 22→35; family-mean **29.19→40.38%**.
- Diagnostic difference of treatment gains: -13.84 percentage points (-25.00 to -2.40 in descriptive 2,000-pair bootstrap interval). Hence the marker-specific hypothesis is not supported here. Positive generic structural generalization on marker-free shapes remains possible. This is a paired family diagnostic on our own reviewed/weak corpus, not a language-wide population estimate or human-verified etymology.

## Cross-boundary lookalikes
- Pali-compatible consonant graph pairs: 143 true cuts, 237 true joins. Cut recall 135/143→137/143, join recall 214/237→212/237.
- Sanskrit-associated graph pairs: 71 true cuts, 389 true joins. Join recall 378/389→382/389 but true cut recall worsens 67/71→62/71. Extra glued cases demonstrate that one cannot hard-merge by loan-pattern cues.

## Interpretation and next experiment
Don't treat an orthographic prior as a dictionary substitute by itself. Distinguish identical shape/pair instances occurring inside a word from those crossing unrelated words using family-separated contrastive training; account for loan adaptation, multi-language compounds and annotation convention. Generic structural features could still reduce lexical memorization, but the present evidence does not justify promoting an Indic-specific expert. Keep T25 as strict official leader until broad independent quality improves.

See sibling T28 documentation for linguistic sources and generic feature definitions. Public source and aggregates include no raw corpus sentences, held target identities, or prediction rows; pinned authorized hard corpus required to reproduce split and training.
