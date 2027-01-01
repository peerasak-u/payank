# Training-only coverage audit: clean v4 + provisional broad reannotation

Scope: only the 4,133 clean-v4 training rows and the 1,185 provisional T72 training rows. No model, held data, other corpora, or benchmarks examined. This is a coverage description, **not** a label-quality verdict, score prediction or approval to train/publish. No row text, token list, row identifiers or hashes are included.

## What the proposed addition buys

| Measure | Clean v4 | T72 only | Deduplicated union |
|---|---:|---:|---:|
| Normalized unique rows | 4,133 | 1,185 | 5,318 |
| Pure Thai token occurrences, short labels | 37,972 | 9,833 | 47,805 |
| Pure Thai token types, short labels | 6,018 | 2,633 | 7,050 |
| Pure Thai token types, long labels | 6,439 | 2,602 | 7,580 |
| Adjacent Thai token pairs, short labels | 23,336 | 6,650 | 28,267 |
| Internal Thai token triples, short labels | 25,865 | 6,702 | 32,161 |
| Types with at least two distinct internal left/right contexts, short labels | 1,998 | 701 | 2,318 |
| Rows with <=3 pure Thai tokens, short labels | 202 | 27 | 229 |
| Rows with >30 pure Thai tokens, short labels | 107 | 2 | 109 |
| Rows with <=15 nonspace codepoints | 120 | 0 | 120 |
| Rows with >120 nonspace codepoints | 201 | 23 | 224 |
| Thai + Latin script present | 473 | 51 | 524 |
| Thai + decimal digit present | 837 | 197 | 1,034 |
| Thai + other letter script present | 4 | 0 | 4 |

There are no duplicate normalized rows within either dataset or between them, including when Unicode whitespace is entirely removed (diagnostic only). Main identity uses NFC, case-folding, and trim/collapse whitespace; exact normalized identity also agrees. This does **not** prove near-duplicate template or paraphrase independence.

Short labels add 1,032 types (+17.15%), of which 936 occur once and only 96 at least twice. Long labels add 1,141 (+17.72%), of which 1,046 occur once. Of the 6,296 new short-label triples, 5,519 have a previously known center type; 1,272 existing types gain a new internal context. This suggests genuine contextual breadth rather than only memorization of a new vocabulary. Length breakdown of new short-label types: 5 at 1–2, 112 at 3–4, 273 at 5–6, 283 at 7–8, 293 at 9–12 and 66 at >12 codepoints. Long labels add 213 >12-codepoint types, illustrating why both proposed label conventions must be reported.

Source mix: clean v4 is 3,573 T69-targeted and 560 T71-coverage; addition is 415 wiki, 340 TALPCo weakword source, 336 Tatoeba and 94 syntheticNER. Short-label novel type counts by candidate source are 757, 66, 94 and 134 respectively; these are nonexclusive. Wiki is the major vocabulary boost; conversational sources add contexts but comparatively fewer novel types.

Conservative sensitivity: short/long agree and no mask fields are populated on 781/1,185 candidate rows, compared with 2,523/4,133 base rows. Those 781 rows contain 478 types not found even in the *entire* base short-label set (659 vs base's own strict subset). Provisional labels in other rows are not assumed to be fully adjudicated. Respect masks in training; do not silently turn uncertain boundaries into hard targets.

## Orthographic proxies and mixed-script evidence

Short-label novel Thai types matching rare Indic-associated consonants: 151; double-ro: 24; thanthakhat: 197; mai taikhu: 42; doubled-consonant proxy: 62; selected loan-like initial clusters: 50. These categories overlap and are approximate shape detectors, not etymological or named-entity classifications. Neither positive nor negative classes alone prove learned transliteration/Indic handling.

Directly adjacent character transitions are deliberately counted separately from mere row-level script presence. T72 adds 30 rows with Thai→Latin, 22 with Latin→Thai, 78 with Thai→digit, 68 with digit→Thai; rows can occur in multiple directions. 21 of the 22 Latin→Thai rows are from syntheticNER; Tatoeba has none of these direct mixed-script transitions. The addition does not cover new other-letter-script rows. Both codepoint-level directions and token/boundary labels matter. See aggregate JSON for exact regex and occurrence counts; no raw tokens appear.

## Next review/training-data priorities (training-only)

1. **Repeat context, not duplicate text (priority 1).** The new type tail is nearly all singleton. Generate 120–180 original rows organized around a limited number of orthographic/semantic patterns, with varied left/right contexts, positive merges and negative adjacent-word controls; assign whole families to review batches before annotation. Target at least 100 additional types with >=2 internal context combinations (training-only). No exact duplicate strings, no benchmark-derived examples.
2. **Short real chat and mixed boundary direction (priority 2).** Add 100–150 varied short turns (including <=15 nonspace codepoints) and direct Latin↔Thai / digit↔Thai examples, balanced by direction, with spaces/punctuation controls. Include Thai digit, abbreviated and version/date/identifier-like patterns, and a small other-script slice where relevant to real deployment. Avoid making syntheticNER the sole generator. Target >=30 genuinely distinct rows per direct direction, >=60 ultra-short rows; select by raw shape before labeling.
3. **Long realistic contexts (priority 3).** Add 60–100 rows of independently constructed formal passages, multi-clause chat/document text and multi-entity text, including >120 nonspace codepoints and >30 Thai tokens where naturally possible. Candidate adds only 2 rows with >30 Thai tokens; avoid mechanically concatenating short rows.
4. **Contrastive orthography (priority 4).** Include 80–120 productive Thai/Indic/loan-like spelling contexts across family-distinct names, formal words, and matched false-positive controls with an actual word boundary; include shapes with and without the proxy markers. The current counts indicate exposure, not that any model can distinguish origin or boundary. Keep compound/paired-word ambiguities as explicit contextual pairs rather than teaching a literal dictionary.
5. **QA gate before any expansion:** independent dual annotation from raw text; third adjudication for disagreements; keep partial masks and quarantine unresolved cases. Recompute the same aggregate distributions, normalized row collisions, near-template groups (training only), source/shape mix, mask status and contrastive family coverage before considering a new dataset version. Select fresh examples without consulting held/test data. A later model experiment is separate; diversity metrics alone cannot justify model promotion.

Counts are descriptive across provisional label conventions, not gold assertions. Context pairs/triples skip whitespace-only tokens but never punctuation/non-Thai tokens; Thai types require all code points from Thai letters/marks and at least one consonant, excluding Thai digits and mixed labels. Length counts codepoints including combining marks, not syllables. Source metadata and orthographic proxies can overlap. No sensitive raw text or token lists have been exported.
