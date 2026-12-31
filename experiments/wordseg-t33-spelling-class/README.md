# T33: orthographic class inference and candidate-span wordness

Question: can written consonants, vowels, codas and following consonants predict Thai word-form regimes without a runtime lexicon or exact lexical identity? Unlike the earlier contextual ranking experiments, this study uses **isolated spelling only** and then separately tests whether the evidence actually helps word-boundary decisions.

## Sources and labels
See the two sibling source curation reports: [native / Indic](../wordseg-t33-native-indic-curation/) and [Khmer / modern loan](../wordseg-t33-loan-curation/). Total: 474 source-grounded isolated word examples, 429 conservatively merged lexical family groups. Native 110 (pedagogical and comparative Tai examples, not independently verified proto-Tai etymologies); Pali 80, Sanskrit 109, dual/mixed Indic 29; Khmer 60 and modern loan/transliteration 86. Royal register is not a source language. Label ambiguity and educational example selection are important limitations. Word examples are private offline supervision only.

The source-held split has train+fit 258 words and held 216 words: native 19, Indic 147, Khmer 22, modern 28. Morphological family components are kept together. Indic held is a distinct academic Royal Academy etymology list, native held a comparative Tai source; Khmer and modern held by source document. Modern held also changes language/domain distribution (French unseen, Japanese absent held). The source-held design is a transfer diagnostic, not a randomly sampled population estimate.

## 71 abstract spelling features (no word-string lookup)
- Geometry control: character count and Payank grammar syllable count.
- Initial consonant class and uncommon/Indic letters; vowel symbol inventory and relative syllabic frames; tone and cancellation marks.
- Written final grapheme groups aligned to broad Thai coda classes: canonical ก/ด/บ/น etc. versus alternate written codas (including ป/พ/ภ, จ/ญ/ร/ล, etc.); actual Payank coda hypotheses separately. Do not assume exact phonetic realization from written letters.
- Pali-like adjacent varga and row compatibility (row 1→1/2, row 3→3/4, row 5→same varga), cross-varga clusters, Sanskrit markers ศ/ษ/ฤ/ฦ/รร, short weak initial syllables, consonant clusters, implicit vowels. Raw adjacency may also occur across syllables and does not prove a Pali-origin word.
- Generic shape counts and normalized proportions. No exact word or syllable hashes/identities. Letter groups and specific orthographic symbols are allowed evidence, not a dictionary or exception list.

## Fixed logistic model, source-held class accuracy
Balanced accuracy means equal weight per class. Geometry is fixed control; no hyperparameter selection on source-held rows.

| Feature group | Four-class balanced accuracy |
|---|---:|
| Geometry only | 55.23% |
| Consonant patterns | 61.24% |
| Written coda patterns | 66.33% |
| Vowel patterns | 68.70% |
| Tone/marks | 67.59% |
| All 71 | **71.87%** |

Full 4-class ordinary accuracy 62.50% (135/216); class recall native 17/19, Indic 82/147, Khmer 14/22, modern 22/28. Five-class distinguishing Pali vs Sanskrit yields 65.69% balanced accuracy (geometry 47.12%); Pali 22/52, Sanskrit 43/66. Class overlap is real and source-dependent. Grouped CV on full curated pool is provided as a secondary descriptive result, not the source-held score.

**Length-matched diagnostic:** native vs merged Indic source-held, weight to equal class mass within exact character length and syllable-count strata. Geometry baseline 50.00%, all spelling features 84.27%, support 85 observations with effective balanced mass 32. This gives directional evidence beyond mere length; small overlapping strata and educational/source selection mean no population estimate. All-four-class matching has only 8 effective rows and is not a strong comparison. Source etymology is not always uniquely recoverable from spelling.

## Does the class actually help delimit words?
Separate refit of the fixed origin classifier for this next diagnostic: 357 eligible offline words, exclude 94 isolated words matching independent natural diagnostic tokens and 23 matching previously reserved signatures. No official benchmark training. Candidate positives are actual annotated gold-token spans and negatives are concatenations of 2–4 consecutive gold tokens, no surrounding text. Train on 4,658 pinned reviewed/authored hard-only rows; T26 lexical-family reserve fit238/held241. Weight both classes equally within each exact character-length and syllable-count stratum.

| Candidate scorer | Fit balanced AUC | Held balanced AUC | Held balanced accuracy |
|---|---:|---:|---:|
| Geometry only logistic | .5000 | .5000 | 50.00% |
| Raw spelling logistic | .7601 | .7610 | 67.20% |
| Raw spelling MLP24 | .8352 | **.8361** | 76.52% |
| Geometry + class posterior/density MLP24 | .7046 | .7018 | 64.88% |
| Raw spelling + class posterior/density logistic | .7660 | .7648 | 68.50% |
| Raw spelling + class posterior/density MLP24 (fit winner) | .8479 | .8211 | 74.17% |

The written patterns do have useful word-shape signal. However, compressing them into an origin-class posterior does not improve the strongest word-candidate model on held. Isolated labeled words are source-biased, and negative candidates cover concatenations rather than every possible error type. Candidate AUC is not tokenizer accuracy. MLP stopped at pre-set 12 epochs, and one logistic arm reached the preset iteration limit; no post-held tuning.

## Actual boundary integration: rejected
Frozen T25 boundary margins combined with frozen raw-shape or raw+type wordness scores in a segmental DP over legal cuts. Fit-only grid chooses the coefficient on independent 165 fit; held 174 checked after selection. Preserve original T25 long edges and lossless mixed text.

| Decoder | Fit macro Word F1 | Held macro Word F1 |
|---|---:|---:|
| Original T25 (fit winner) | **88.2204%** | **90.5011%** |
| Best nonzero raw shape (coef .20) | 88.0701% | 89.9211% |
| Best nonzero raw+type (coef .025) | 87.8561% | 90.4681% |

No promotion, no official score, and no claim of deployable speed. The candidate scorer and orthographic class model (frozen learned numeric weights only) are archived separately, not bundled into production T25. Useful isolated pattern inference is not the same as better segmentation. Next test the sequence of onset/vowel/coda/following consonant roles rather than counts or generic postprocessing.

Raw example words, provenance tables with exact words, candidate feature matrices, held rows, and identities are private. This archive contains diagnostic source, numeric weights, feature names and aggregates only. Source scripts require the authorized private input corpus and original T25/experiment directory layout.
