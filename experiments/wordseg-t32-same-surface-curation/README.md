# T32: curated same-surface contextual segmentation study (dataset audit)

## Why mine same surfaces?
Identical contiguous Thai spelling can support distinct token boundaries depending on its syntactic/semantic context. This is a stronger challenge for contextual segmentation than different spellings with similar graph patterns, because the entire ambiguous surface is unchanged. Plausible classes include lexicalized location/object nouns versus relative clauses, fixed compounds versus independent sequential grammatical words, and personal-name/title readings versus grammatical particles. This does **not** imply every spelling can be resolved from orthography alone, nor that every annotation difference is a true semantic contrast.

## Mining and manual screen
From 5,325 reviewed/authored rows of the pinned T23 hard training source, enumerate 1–4 contiguous gold tokens over Thai surfaces of 4–14 code units with endpoints on gold boundaries. Group equal surface strings with different internal cut sets. After excluding prior reserved diagnostic target signatures, this yields 570 candidate **conflicts**. They are not 570 verified model errors or 570 genuine ambiguities.

- 391 candidate surfaces have whole-token vs split patterns, 179 have two or more nonempty cut patterns.
- Using up to the first five examples per pattern, 109 candidate surfaces show at least one exact source-name intersection between pattern groups. 367 show at least one shared rough source clan (defined here as prefix before the first hyphen).
- These source overlap counts are approximate descriptive evidence, not proof that annotations are inconsistent: context may still explain differing labels, and a source name does not equal a consistent annotator.
- Manually screened 34 selected candidate families, seeking actual syntax/semantics changes rather than merely different source guidelines. Common cases like nominalizer granularity, pronoun conventions, and identical compounds labeled differently despite the same meaning were not automatically admitted. Only this limited subset was semantically reviewed; no claim about the remaining 536 candidates.

After filtering full contexts for prior reserved diagnostic signatures (T26/T27/T28/T29 family partitions, prior loan-contrast fit/held focal signatures, T30 fit/held signatures, T31 eight authored probe surfaces) and target signatures from the opposite split, retained **26 surface families, 99 contexts**:

| Split | Surface families | Related groups | Mined reviewed contexts | Additional authored focal contexts | Total |
|---|---:|---:|---:|---:|---:|
| Train | 15 | 14 | 33 | 21 | 54 |
| Fit | 4 | 3 | 13 | 7 | 20 |
| Held | 7 | 7 | 12 | 13 | 25 |

Each retained family has at least two distinct contexts and two distinct cut patterns. Mined-only both-pattern family counts are 11 train, 4 fit, 2 held. Additional authored contexts use focal labels only (no assertions outside the focal span). They should be evaluated separately from purely mined pairs; this is **AI-curated and -authored preliminary data, not independent human gold**. One held proper-name/title contrast is especially subjective and should be reported as such rather than used as strong evidence of semantics.

## Schema, integrity, and split
Private records contain text, a/b offsets (UTF-16 compatible for Thai BMP focal strings), relative internal cuts, family, related familyGroup, split, provenance source, and notes. Genuine mined examples include pinned rowIndex and complete original token segmentation. Every mined endpoint and internal cut is checked against that segmentation. Authored focal-only rows have null full tokens and null rowIndex by design. Related variants are grouped into one split; source contexts, focal families, chosen 5-character signatures, and related groups are disjoint across folds.

No official benchmark data accessed. Prior probe identities and authored held target signatures are excluded from all curated rows. True lexical OOV requires the trainer to exclude reserved family strings/signatures from the complete training corpus, not just separate context examples; this curation alone does not prove lexical OOV. In particular, common strings may cost many training rows to reserve, and any context-only held result must be labeled honestly rather than presented as lexical OOV.

Raw curated contexts, target families and candidate mining output are private. Only this summary and aggregate JSONs may be published. The private checkpoint contains source scripts, curated data, and the mined candidate sample required to reproduce the selection with the separately authorized pinned corpus.
