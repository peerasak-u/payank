# T252/T255/T256/T257: Redundancy feasibility, source provenance and controls

## T252: soft-prefix redundancy audit
Exact 357,594 aligned own training prefix positions /11,603 rows, all41 features and S/L/fold alignment; trusted EGC354,220, 1,456 protected prior correction/target positions. Active31+S/L duplicate excess80,835; adding bit-identical FLOAT32 target criterion leaves52,043 excess (44,266 00,7,068 11,709 10). 2,102 distinct target float patterns. After EGC/distinct-row/retained-representative/protection constraints, 16,781 same local raw context (13,975/2,637/169) and 31,951 additional representation-only (27,435/4,065/451), total48,732. No full-text duplicate donors; substantial authored/wiki concentration and many missing family IDs. This is feature/target redundancy, not proof of independent semantic duplicate. Never copy an old soft target onto a new input.

## T255: VISTEC pinned-source audit
Read-only recheck of actual earlier T209 local pinned artifact, all transfer models unpromoted. Raw train40,000, processed train40,000, raw test10,000. Exact original markup-strip/pipe-join transform reconstructed all40,000 raw train lines (zero mismatches); selected1,600 exact source-line/map/hash and stored LONG roundtrip. Raw train/test unique normalized overlap11 (16 train-row occurrences excluded by original raw guard). Raw test 9,999 unique normalized equals official VISTEC raw text set. All seven official raw files, total40,073, hashes verified unchanged. Independent recheck selected1,600 against all40,073 official RAW fields and separately original test10,000 found zero exact, containment, 5gram Jaccard≥.8 or smaller-overlap≥.95 with ratio≥.6 hits. Selected reconstructed processed surfaces identical to raw, same guard applies.
No upstream revision reread, no document/account or semantic paraphrase independence established. Alternative OSKut-scads split discussed in benchmark paper is not this pinned train file. No official test labels/predictions accessed or new source fetched. Keep prior external transfer unpromoted; do not overstate cross-domain independence.

## T256: unique-slot placement ablation
Same exact T243 370 novel records (338 S/L00,32 11), identical targets/order/count/steps, but substitute into original globally unique active31 representations rather than duplicate slots. Nearest eligible original slot matching within S/L+hard target, excludes prior donor/representative/correction conflicts. Absolute matrix-position displacement median19, mean24.65, p95 61, max96; row displacement median1, p95 3. Placement still confound; unique representations deliberately removed ONLY for diagnostic.
| Seed | Original historical F1 | T243 duplicate | T256 unique |
|---|---:|---:|---:|
| 6101 | 91.97275 | 92.04455 | 92.16987 |
| 7103 | 91.61437 | 91.56877 | 91.60222 |
OOV recall original/duplicate/unique: seed6101 60.27/62.13/61.87%, seed7103 58.40/59.47/60.27%. Both unique arms slightly higher historical F1 than duplicate arms, mixed versus original. Data novelty could drive gain; no evidence duplicate placement itself improves more. Exact baseline reproduction and runtime parity; no promotion.

## T257: Independently inferred soft targets matched exactly
Existing frozen original T184 fold0/1/2 teacher artifacts; replay all357,594 original soft-target bytes exactly. New strict own T241/T247 records previously unseen by teachers; predeclared deterministic family-hash assignment to one frozen teacher, same b18 2bit inference/temperature/sigmoid/float32 .8 hard S+.2 p. This is independent frozen-teacher pseudo labeling, not literal new cross-validation. New targets computed **before** donor matching, no copying. 98 rows/1,838 positions, 629 new unique active vectors after exclusion prior substitutions and known vectors. Exact S/L and generated FLOAT32 target equality matches565/629 safe prefix donors (117 00,437 11,11 10; same raw context479 and representation-only86), 64 unmatched, retain all prior and reserved representations. Exact original target bytes/order/count/steps unchanged. Total 1,545 substitutions (prior T250 hard tail980 + prefix565). Paired T250 controls reproduce byte-identically.
| Seed | T250 historical F1 | T257 F1 | OOV recall before→after | T257 bytes |
|---|---:|---:|---:|---:|
| 6101 | 92.08847 | 92.18226 | 61.3333→60.5333 | 88,573 |
| 7103 | 91.86775 | 91.65038 | 60.8→59.2 | 88,452 |
Mean −.06179 pp historical, OOV regress both. Exact decoding/packed/plain token and direct logit parity. Feasible data engineering technique but not accuracy improvement in this trial. Preserve frozen T250 prospective candidate, no promotion.

All findings are training-only or historical development diagnostics, not fresh held/official scores. No raw texts, labels, predictions, private identifiers/hashes, binaries or third-party weights in report. T226 retired permanently, T212 remains best verified compact challenger, production unchanged.