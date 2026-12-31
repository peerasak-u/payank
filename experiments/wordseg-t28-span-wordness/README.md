# T28: span-level phonological wordness experiment

Question: can generic Thai syllable shape distinguish an entire word from arbitrary contiguous multisyllabic spans without lookup? This is a diagnostic candidate classifier, not an etymology classifier or a released tokenizer.

Features: character category counts, consonant-class pairing (including Pali-associated homorganic clusters), รร/rare-letter/implicit-vowel/mark patterns, syllable analysis (unknown, open/closed, short weak presyllables, codas, silent letters) and preceding/following syllable shapes. No exact word or syllable identity is a feature. Linguistic rationale: [Indic orthography](https://www.tci-thaijo.org/en/articles/social06-194404), [monosyllabic Indic loan counterexamples](https://so06.tci-thaijo.org/index.php/husojournal/article/view/270456), [Khmer coda adaptation](https://so03.tci-thaijo.org/index.php/mekongjournal/article/view/44286), [English loan phonotactics](https://lingphil.mit.edu/papers/kenstowicz/loanword_adaptation.pdf). These sources inform soft evidence, not deterministic rules or origin labels.

Pinned T23 hard training only; reuse T26's family-reserved fit/held split for diagnostic (not fresh untouched by all previous studies). Train reviewed/authored plus deterministic 1/8 other rows: 8,348 rows, 32,034 positive and 90,714 sampled negative aligned contiguous 2–6 syllable spans. Compare models with exact character-length and syllable-count stratified sample weights, balancing positives/negatives within each stratum. Fit chooses threshold using weighted accuracy and candidate family by balanced AUC. Held only reports. No benchmark access.

| Shape scorer | Fit balanced AUC | Held balanced AUC | Held balanced accuracy |
|---|---:|---:|---:|
| Geometry only | 0.500 | 0.500 | 50.00% |
| Logistic, orthography | 0.641 | 0.640 | 59.01% |
| Logistic, orthography+context | 0.715 | 0.712 | 64.06% |
| MLP24, shape | 0.728 | 0.707 | 64.92% |
| MLP24, shape+context | 0.774 | 0.745 | 67.80% |

Focal held positive recall for fit winner only 79/237 (33.33%), so the classifier is not a reliable unknown-word detector. The held candidate pool includes known words too; class-balanced AUC is not word F1. Frozen 28,229-byte JSON scorer retained. MLP stopped at specified 12 iterations (not fully converged).

**Actual segmentation integration:** merge-only residual DP on T25 token candidates that align to grammar syllables. On 165 independent fit, baseline macro 88.2204%; all nontrivial merge thresholds reduce it (best 87.8856%, three merges). Baseline selected, 174 held macro 90.5011%; no official run or promotion. Signal from arbitrary span classification does not automatically generalize to hard competing word boundaries. Next train against paired gold-span vs gold-word concatenation and out-of-fold segmentation mistakes, then fit jointly rather than post-process.

Source and aggregates only. The scripts require authorized private pinned corpus and partitions; raw features/rows/target identities/predictions not shipped. 
