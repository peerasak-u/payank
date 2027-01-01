# T65 training coverage audit (aggregate only)

Scope: T61 clean train (2,329 rows) and **only** T63 train partition (636 rows). No fit/held records, benchmarks, model predictions, or outside corpora used. Counts describe the supplied short-token annotations; masks mean they are not a gold lexicon. Thai lengths are Unicode code points, and spelling features are orthographic proxies, not inferred syllables, phonetic codas, or etymology.

## What the evidence says

| Measure | T61 | T63 train | Combined |
|---|---:|---:|---:|
| Rows | 2,329 | 636 | 2,965 |
| Pure Thai token occurrences | 19,026 | 7,742 | 26,768 |
| Distinct pure Thai types | 4,501 | 1,754 | 5,167 |
| Types seen once | 2,761 | 988 | 3,072 |
| Rows with at least one mask | 1,044 | 259 | 1,303 |
| Exact text duplicate rows (excess) | 0 | 0 | 0 |
| Types of ≥13 characters | 156 | 26 | 173 |
| Rows ≤3 nonspace tokens | 28 | 1 | 29 |
| Rows ≥17 nonspace tokens | 90 | 173 | 263 |

T63 introduces **666 unseen Thai types**, with 1,088 types shared with T61. Its top 50 Thai types account for 41.28% of occurrences versus 29.55% for T61; this is concentration, not by itself useless repetition. In the combined pool the ten most frequent short types have 3,723 occurrences across 3,267 summed distinct immediate neighbor pairs (median 313 pairs per type). These are function-word-like short tokens, not manually classified parts of speech. No evidence of mass exact duplicates: only 13 excess rows share even the very coarse token length/script/tone shape, and just 2 excess among rows with at least 8 tokens. Structural similarity can be legitimate, so these proxies cannot certify semantic independence or rule out paraphrased templates.

Coverage is uneven across sources. Five T61 source labels represent repair/teacher provenance rather than verified text domains; T63 contains 178 LotusDis, 156 MASSIVE, 151 Wiki, 141 Tatoeba and 10 OASST2-labelled rows. Wiki contributes 138/173 T63 rows of ≥17 nonspace tokens and 189 of its long-word types, while T55 provides 172 of 293 T61 Latin-containing rows. Therefore long explanatory text and unspaced mixed-script behavior are highly source-confounded. All 636 supplied T63 training family IDs are unique.

## Prioritized additions (proposed train-only data construction, not measured improvements)

1. **Context-conditioned compound/composite boundaries.** 247 concatenated Thai surfaces appear both as one ≥4-character token and as two adjoining tokens; 183/247 have one label supported just once, and only 64 have ≥2 occurrences of both labels. This may represent valid context contrast, annotation ambiguity, or accidental concatenation. Have human/teacher pairs review genuine contrast candidates; write matched frames with different surfaces and positive/negative boundaries. Avoid repeating a favorite compound or resolving disagreement by arbitrary majority.
2. **Long unfamiliar transliteration-like sequences and paired compound controls.** Only 173 types ≥13 characters (3.35% of types); 747 distinct ≥9-character types have a cancellation mark or three adjacent consonants, but only 168 have multiple immediate neighbor pairs. Sample by generic cluster/coda/vowel sequence, then vary stem family, length, and sentence context. Include native multiword negative controls with structurally similar adjacency. No literal name list; source-family disjointness matters.
3. **Indic-compatible and royal/formal spelling variants.** Common consonant clusters are abundant (13,421 tokens), so broad cluster drills would waste budget. Target rarer configurations: doubled ro-rua 88 types (only 30 in multiple neighbor pairs), cancellation-plus-Indic-compatible letter 207 types (57 in multiple contexts), historical vowel signs 32 types; nikhahit 4 types and phinthu 1. Add cancellation/cluster/vowel position contrasts across formal and everyday contexts; do not assign etymology labels or over-sample archaic signs unlikely in target use.
4. **Unspaced mixed-script transitions.** Only 136 rows with direct Thai–Latin adjacency; T63 contributes zero. Thai–digit direct adjacency 275 overall but only one T63 row; Latin–digit direct adjacency 48, and URL/email-like 2. Construct natural product/route/document references with prefix, suffix, punctuation, ID and script transitions; include spaced controls and decimal/date/time separators. Avoid memorizing specific identifiers.
5. **Compact spontaneous utterances and tail particles.** Only 29 rows have ≤3 nonspace tokens and 82 rows ≤20 characters. Generate independently worded chat fragments, terse requests, correction/confirmation, omitted subjects, noise, and sentence-final particles with leading/trailing whitespace variation. Include positive and negative boundary control; do not repeat the same instruction template.
6. **Punctuation, abbreviation and reduplication context.** There are 203 rows with a narrow two-part dotted abbreviation regex, but 104 of these are in T63; only 104 rows match decimal/time, 38 include repetition marks, and just 13 Thai types include a repetition mark as part of the token. Contrast leading-space/start abbreviations, ordinary sentence dots, decimals and adjacent punctuation; decide label policy before generating. Treat marker attachment as a QA target, not an instruction to change segmentation standard.
7. **Long, multi-clause text across several domains, not just Wiki.** Only 14 rows have 33–64 nonspace tokens, all T63 Wiki; none have >64 tokens or >160 characters. Add varied real-like explanatory narrative, technical/commerce descriptions, instruction sequences, and dialog, alongside long clauses that create genuine ambiguity. Require variation in clause organization and orthographic patterns.

## Acceptance criteria before adding rows

- Select target pattern classes from these training-only counts. Draft 30–60 independent families/class before allocating more; family is a spelling root/structural form plus template, not a sentence ID. Balance merge/split examples where linguistically legitimate; reserve source/family-disjoint new development trials without touching the existing fit, held, or benchmark partitions.
- Require two annotators or an adjudicating reviewer with a concise policy for ambiguous compounds, names, punctuation and mixed text. Preserve masks or quarantine unresolved boundaries. Verify reconstruction, legal positions, NFC policy, no exact duplicates, and report near-template/family concentrations separately from repeated function words.
- Track **new unique positive and negative families**, class/type coverage, neighbor diversity, sources and mask rates rather than raw number of rows. Compare the proposed tranche with current training under a frozen protocol only after label/coverage review. These are hypotheses about OOV coverage, not claims of accuracy gains.

All numerical details and method notes are in `coverage-aggregate.json`; neither output contains raw line text, tokens, or word inventories.
