# T67 targeted clean additions: training-only coverage

Compared 2,965 T65 clean train rows with 608 T67 train additions. The normalized-text union contains 3,573 unique rows (+20.5%), zero normalized exact-text overlap. No test/held partitions, public benchmark, model output, or other corpus was used. Primary figures use short annotation tokens (whitespace excluded where counting tokens).

| Coverage feature | T65 | T67 additions | Combined |
|---|---:|---:|---:|
| ≤3 nonspace tokens | 30 | 70 | 100 |
| ≤20 Unicode codepoints | 82 | 176 | 258 |
| Both short criteria | 2 | 70 | 72 |
| >160 codepoints | 0 | 22 | 22 |
| Direct Thai–Latin adjacency (rows) | 136 | 72 | 208 |
| Direct Thai–digit adjacency (rows) | 300 | 71 | 371 |
| Period (rows) | 344 | 83 | 427 |
| Repeated dotted abbreviation shape (rows) | 213 | 5 | 218 |
| Reduplication mark (rows) | 38 | 19 | 57 |
| Other Unicode punctuation (rows) | 468 | 81 | 549 |
| Thai abbreviation mark (rows) | 15 | 0 | 15 |
| Thai token ≥13 codepoints (unique types) | 170 | 60 | 222 |
| Long Thai token, transliteration cue proxy (unique types) | 105 | 37 | 139 |
| Long Thai token, Indic cue proxy (unique types) | 67 | 10 | 72 |
| Same-surface whole versus split contrasts (unique types) | 140 | 7 | 176 |
| Thai surface + neighbor context pairs | 24,014 | 5,419 | 29,220 |

## Interpretation

- Clear gains in terse text (+70 rows meeting both length thresholds; 57 explicitly chat-labelled), long contexts (first 22 rows >160), Thai–Latin adjacency (+53%), reduplication (+50%), and distinct long Thai words (+52, +30.6%). T65 lacks domain tags, so baseline terse counts cannot be labelled chat directly. T67 includes 365 chat rows; 153 meet the 20-character threshold.
- New long-word cue diversity favors transliteration: +34 types versus only +5 Indic-cue types. Added categories explicitly tag 44 transliteration and six Indic rows, though orthographic proxies overlap and are not etymological classifications. Long-token sensitivity check retains +73 long-word types, +35 transliteration-proxy types and +16 Indic-proxy types.
- Same-surface contrast expands 140→176 (+36, +25.7%), including 29 newly visible only across corpora. Only seven clean observed contrast surfaces occur wholly within T67 under the strict unmasked criterion; 123 compound-labelled rows in 43 metadata families do not themselves prove both segmentation labels are represented for every family. Distinct contrast positive/negative context pairs increase 499/403→608/493. Label disagreement may contribute, so this is coverage, not verified linguistic correctness.
- T67 has 352 annotated families (188 with ≥2 rows; 68 with ≥3), and adds 452 Thai surface types plus 5,206 distinct surface-neighbor combinations (+21.7%). T65 has no comparable explicit family tags.
- Remaining relative weaknesses: repeated dotted abbreviation shape (+2.3% rows), zero new Thai abbreviation-mark rows, limited distinct long Indic-like forms, and relatively few wholly internal clean compound contrasts. The counts measure exposure only, not segmentation accuracy or generalization.

Methods and secondary long-token sensitivity figures are recorded in coverage-gain-aggregate.json. No raw text, individual family IDs, or token lists are retained in either deliverable.
