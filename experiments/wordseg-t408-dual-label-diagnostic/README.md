# T408 — why frozen T406 dual requalification failed

Data-only post-qualification diagnostic on exactly the 320 previously re-reviewed TRAIN rows. Both review streams and original labels/masks already frozen. No re-review, new labels, predictions, fitting, official/retired/evaluation-only access, or gate change. Source identity and original masks replay through exact T406 code. All 320 frozen statuses and 15,755 joint support match (27 qualified, 293 not). 313 distinct roots. No public raw, row IDs, per-row records, or source identifiers.

Each native legal original task-trusted gap: uncertainty takes precedence if either review marked that task gap; otherwise a consensus original, consensus different, or reviewer disagreement. For both-task trusted intersection, use nested states 00 (join both), 10 (S-only cut/granularity) and 11 (both cut). Root-balanced percentages weight each root equally across its own relevant gaps within each stratum. Known root-balanced percentages recompute root weights after excluding uncertainty; not pooled occurrence rates.

| Task | Gaps | Both original | Both changed | Reviewer disagree | Uncertain | Root-balanced original (all / known) |
|---|---:|---:|---:|---:|---:|---:|
| S | 15,771 | 14,983 (95.00%) | 459 (2.91%) | 228 (1.45%) | 101 (0.64%) | 94.34% / 95.28% |
| L | 15,759 | 15,249 (96.76%) | 182 (1.15%) | 229 (1.45%) | 99 (0.63%) | 96.00% / 96.93% |
| Joint | 15,755 | 14,708 (93.35%) | 531 (3.37%) | 417 (2.65%) | 99 (0.63%) | 92.48% / 93.40% |

For joint root-balanced all gaps, consensus other 3.71%, reviewer disagreement 2.85%, localized uncertainty 0.96%. The rejected rows have 1,054 distinct native trusted defective positions across tasks (any reviewer mismatch or uncertainty, deduplicated by position). Distribution: 0=27 rows, 1=79, 2=69, 3–5=80, 6–10=56, ≥11=9. Thus 148/293 rejected rows (50.51%) failed on just 1–2 positions; 228/293 (77.82%) on at most five. No outside-native uncertainty. All 104 rows of raw length ≥80 UTF16 units failed strict certification, but joint gap rates are similar across length strata, not evidence of sharply worse long-row gap consistency. Whole-row exactness compounds many gaps.

**Systematic granularity shift, not just scattered noise.** In S, both reviewers add cuts at 454 old joins and remove only five old cuts. In L, 124 added vs 58 removed. Joint known same-review transitions:

| original → new | equal | added/changed |
|---|---:|---|
| 00 | 10,368 | 347→10; 54→11 |
| 10 | 88 | 69→11; 4→00 |
| 11 | 4,252 | 56→10; 1→00 |

The largest changed set (347/531, 65.35%) is a new S-only cut inside an originally intact unit. The existing S-only stratum itself is small but contentious: 244 joint gaps, 88 same, 73 consensus changed, 37 disagree, 46 uncertain. Root-balanced known old-state10 agreement only about 49%, dramatically lower than state11/00. On original S token-associated UTF16 span length 3–4, both changed rate root-balanced all 0%; 5–6=4.19%, 7–12=6.32%, ≥13=5.00% (only 38 roots in final stratum). At a cut, length is max adjacent token length; at a join, containing token length. L's ≥13 length stratum root-balanced consensus changed 3.07%, localized uncertainty 3.18%. Raw-length, original boundary, span-length and anonymous source strata are included in the aggregate. All audited rows belong to one original source category, not a cross-domain conclusion.

**Interpretation:** Strict row rejection is driven both by compounding small disagreements and a material shift toward finer SHORT compounds under T240. This does not establish whether original joins or new consensus splits are linguistically correct or better on official evaluation; dual AI consensus is not independent human gold, one historical source and separate reviewer tendencies can matter. No retroactive alternative labels, relaxed gate or recovery. A future independently selected and freshly reviewed train-data strategy should consider annotation-granularity consistency explicitly, not classify every old join as wrong. The original T406 gate remains failed.

Reproduce: `node audit.mjs`; exact frozen T406 inputs and v13 source mapping must be privately available. Safe archive contains README.md, prereg.json, audit.mjs, result-aggregate.json. No per-gap/row outputs persisted.
