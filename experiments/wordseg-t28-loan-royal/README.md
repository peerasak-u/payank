# Payank T28: loanword-inspired orthographic cues (experimental, not promoted)

The hypothesis is that word-origin-sensitive orthography can help infer boundaries of unseen words without a runtime dictionary. No origin classification is claimed: native Thai, Khmer, Indo-Aryan, royal register, and contemporary loans overlap. Royal register is a sociolinguistic register rather than a single etymological class. Do not merge words by a hard rule based on these cues.

## Implementation
T28 adds 28 hashed categorical cues to the T26 41-feature sparse student. Features are generic (short open/nasal presyllable, coda letter and cluster types, adjacent syllable length, unusual clusters/marks, tone and vowel geometry), not complete word identities. The same 1,048,576-byte INT8 table is reused. Strict dictionary-free T25 abbreviation handling and Payank grammar are retained. T28 does not expand the dictionary.

Sources motivating cues:
- [Phonetic Realization and Structures of Phonological Configurations in Modern Khmer and Khmer Loanwords in Thai](https://so04.tci-thaijo.org/index.php/joling/article/view/181022) describes two-syllable loan prosody, including initial open or nasal-closed syllables.
- [Khmer Loanwords in Thai](https://sealang.net/sala/archives/pdf8/huffman1986khmer.pdf) describes historical derivation by affixation.
- [The Coda in Khmer Loanwords in Thai](https://so03.tci-thaijo.org/index.php/mekongjournal/article/view/44286) studies adaptation of word-final segments to Thai constraints.
- [Issues in loanword adaptation: a case study from Thai](https://lingphil.mit.edu/papers/kenstowicz/loanword_adaptation.pdf) discusses a corpus of 800 English loans and adaptation to Thai syllable constraints.
- [Royal Society transliteration principles](https://www.orst.go.th/iwfm_modal.asp?i=8728397LTG5813223326234222622&m=n) define source-language-specific conventions; they are probabilistic clues in Thai writing, not a reliable etymology classifier.

## Controlled results

T26 fixed hard-train-only partition (33,992 rows, 1,272,941 legal positions), 90 disjoint focal lexical families each for fit and held, no shared anchor 5-char signatures in train. Same seed, epochs, schedule and selection objective as base41. Held and independent held are evaluated after freeze; no official benchmark data was loaded. The hard-only training differs from T25, so T25 is not a matched family comparator.

| Metric | T26 base41 | T28 loan69 |
|---|---:|---:|
| Family fit full-runtime micro word F1 | 81.88% | 82.17% |
| Family held full-runtime micro word F1 | 81.47% | 80.84% |
| Family held focal recall | 115/251 | 114/251 |
| Family held all unknown gold-token recall | 189/450 | 195/450 |
| Independent 174 held macro by source | 87.13% | 87.27% |
| Runtime bytes | 1,103,720 | 1,105,852 |

Post-freeze, focal subgroups are overlapping spelling cohorts, not origin labels: nasal/am short first syllable 10→11/28; Indic-like graphemes 8→9/28; open short first syllable 47→47/85; written coronal coda 19→18/29; silent mark 18→18/22.

An additional AI-authored stress includes 16 fictional brand-like name identities, two contexts each. Their spelling identities are absent from pinned hard and pseudo texts. Exact positive span recall was 11/32 base41, 15/32 loan69, and 4/32 T25; language-like grouping describes intended spelling pattern, not verified etymology. On 16 independent meaningful-boundary negative lookalikes, correct target boundary was 10/16 base41, 10/16 loan69, 14/16 T25. Small synthetic diagnostics with potential annotation uncertainty are not a benchmark, and no parameter selection used their examples. Probe texts excluded.

The generic cue arm does not reliably improve natural held segmentation or focal unseen recall. Novel brand outcome is suggestive but not enough to promote. Next controlled idea: explicitly supervise structural classes and native lookalikes with family-disjoint, context-flipping examples rather than simply adding cues; distill class-specific auxiliary heads into one compact inference encoder. Do not use automatic loan-origin prediction as a hard boundary rule.

## Reproduction
Import `tokenize` from `./package/node-loader.mjs`; run `node verify.mjs`. The archived training and evaluation source scripts depend on separately authorized historical pinned datasets and the fixed private family split (not bundled). No raw rows, benchmark rows, split identities or authored probe texts are included. The interleaved 100-sentence timing in models/ is descriptive only: the base41 implementation computes unused shape features, so elapsed-time differences are not an isolated measurement of the cue cost. This candidate is under the 1,440,000-byte cap; no official score or deployment promotion is claimed.
