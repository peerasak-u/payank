# T28: native/Indic orthographic cues (controlled Payank pilot)
This is an experimental no-word-dictionary research branch, not the official model or an etymology classifier.

## Linguistic hypothesis
A boundary classifier can learn priors from broad orthographic patterns without needing a list of learned words.
- Native-like Thai often uses a short, familiar syllable frame, explicit vowels/tones and conventional codas. Many native compounds are multisyllabic, and many Indic loans have been shortened to one syllable; the cues are soft, not definitions.
- Pali-associated retention includes certain homorganic consonant-stop/aspirate and nasal sequences; e.g. repeated stop graphs in *เมตตา*. Such a pair can also occur across unrelated words, e.g. จิต|ตัวเอง. Pali does not always preserve the full original spelling.
- Sanskrit-associated retention includes heavier clusters, รร, extra consonant letters, ศ/ษ, ฤ/ฦ, and marks for suppressed sounds. Orthography changes, borrowed spellings and lexical exceptions mean these cannot determine provenance. An invented "native vs Sanskrit" binary is not appropriate.
- Mixed etymology inside compounds is expected. The model does not assign a language to a word.

The 40 generic integer features cover consonant varga membership/position and graph-pair classes, native-onset compatibility, rare/silent/explicit-vowel/tonal markers, two side windows, syllable lengths, distances to structural markers and interactions. The varga position of a grapheme is a low-level character property (sometimes identifying an individual grapheme), not a word or morpheme dictionary.

Primary sources consulted:
- Chittapa Sarapadnuke Chaipunya (2019), [Orthography: Influences of Pali and Sanskrit on Thai](https://www.tci-thaijo.org/en/articles/social06-194404).
- Chaipunya (2024), [Loan Word: A Case Study of Pali and Sanskrit Loan Words in the Thai Language](https://so06.tci-thaijo.org/index.php/husojournal/article/view/270456).
- Saroj Buaphanngam, [Vowel Changes in Pali and Sanskrit Loanwords in Thai](https://so01.tci-thaijo.org/index.php/damrong/article/view/91326).
- Chulalongkorn University radio Thai language instructional material, [คำประสมและคำยืม](https://curadio.chula.ac.th/Images/Class-Onair/th/2013/th-2013-09-26.pdf).

## Matched training and family separation
Two fresh sparse INT8 encoders share the same data, sample weighting, learning rate, random seed and 5-epoch budget. Base41 has the original 41 generic/hashed features; Indic81 adds these 40 features. No benchmark data or labels loaded at any point. Pinned T23 hard pool (36,799 rows); fresh family reservation: 178 targets, 89 per fold, all 550 distinct contiguous 5-character target signature strings absent from 34,166 training rows. 234 fit rows / 244 focal occurrences, 223 held rows / 234 focal occurrences. Selection per arm on fit alone (0.7 Thai micro F1 + 0.3 exact focal recall). Held/external checks after freeze; existing T25 had seen the freshly reserved hard corpus families in its previous training, so no T25-vs-pilot claim on that family split.

## Results (standalone JS runtime)
| Metric | Base41 | Indic81 |
|---|---:|---:|
| Family-held full-text micro F1 | 81.38% | 81.09% |
| Family-held exact focal recall | 93/234 (39.74%) | 101/234 (43.16%) |
| Independent held macro (174 rows, per-source) | 87.71% | 87.91% |
| Runtime package bytes | 1,106,719 | 1,106,720 |

Independent held T25 reference macro 90.50%, which remains substantially better than either fresh hard-only pilot. No official test run; no promotion.

## Cue diagnostic by orthography (not verified etymology)
| Focus word contains | Held count | Base41 exact | Indic81 exact |
|---|---:|---:|---:|
| No specific marker | 170 | 67 | 76 |
| Learned-orthography marker | 50 | 20 | 19 |
| Pali-compatible graph pair only | 9 | 1 | 1 |
| Both | 5 | 5 | 5 |

The 8 extra matches are concentrated in no-specific-marker forms, not evidence of special Indic benefit. Very small Pali-associated sample. More informative boundary counts: 144 true cuts and 174 true joins occur at adjacent Pali-compatible consonant graph pairs (45.3% cuts); 86 cuts and 338 joins occur at Sanskrit-associated pairs (20.3% cuts). The latter join recall improves from 317/338 to 321/338 and cut recall from 74/86 to 75/86; the Pali-compatible group slightly worsens. Therefore **do not hard-merge words based on these shapes**.
Recommended next step: train a distributionally balanced annotation set with contrasts across every orthographic regime (native-like, Pali/Sanskrit-like, overlapping Khmer-like, borrowed/name-like, mixed/unknown) and evaluate lexical-family-held exact spans and ambiguous cross-word pairs. Require a gain against matched control before integration.

## Runtime and performance
Both packages are standalone; import `tokenize` from `package-*/node-loader.mjs`. Frozen manifests verify individual hashes and exact packaged bytes.
The original regex implementation is slower (~38.4 ms median of run medians on 100 independent texts / 4,538 code units). Optional fast overlay uses fixed character/graph-pair lookup tables and per-syllable precomputation, no dictionary. Copy the three fast-overlay modules to either tested package and import `tokenize` from `runtime-fast.mjs`; same weights. Feature parity: 41,397 positions; tokenization parity: all 1,796 independent/family-held/family-fit/fuzz inputs (1,000 deterministic generated fuzz strings included). Fast Indic81 median ~22.0 ms, Base41 ~13.6 ms, T25 ~20.2 ms in the same fast-run comparison. These unpinned sequential microbenchmarks ran during concurrent research, not a dedicated speed claim. The optional overlay is separately hashed and excluded from frozen original-package byte figures.

## Source/metadata
`split.py`, `extract.mjs`, `train.py`, `package.py`, `eval-runtime.mjs`, `cue-audit.mjs` record the research workflow; authorized private source corpus and partition/diagnostic inputs are required and are not included. Aggregate results only. No official inputs or labels, no raw training or held rows, no focal identities shipped. Do not use the official benchmark for training or selection.
