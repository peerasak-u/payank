# T226: fresh independent held evaluation of T225

The primary T225 combined repair/distillation candidate and exact matched T197 originals were frozen before raw evaluation labels. T224 selective-only is descriptive. Deployment seed 6101 was preselected, no post-hoc seed selection.

## Fresh raw and blind review
480 natural short texts (120 per each of four domains, 480 distinct source documents), excluding prior raw pools, known train text/families and official benchmark raw overlap. No official benchmark labels read. Two independent blinded annotation passes across all 480 rows. Strict 176; before scoring a third independently assigned blind review of the 301 eligible nonstrict rows, retaining the first 176 byte-identically. Five structurally invalid reviews quarantined across both rounds without editing annotations; 109 added by high-confidence exact SHORT/LONG agreement between independent reviewers. Final held 285 distinct source documents: news 57, Wikipedia 73, spoken 67, social 88. 195 nonstrict not scored. No model predictions opened before final label freeze.

## Pre-registered gate
Primary paired difference in SHORT micro Word F1 averaged across both seeds >0, 10,000 stratified document-cluster bootstrap seed22601 lower 95% CI>0, both seeds nonnegative, no domain regression exceeding 1 pp either seed, <=100,000 bytes and exact packed/plain parity.
| Seed | Frozen T197 | T225 combined | Difference (pp) |
|---|---:|---:|---:|
| 6101 | 87.0688246 | 87.0261438 | −0.0426808 |
| 7103 | 86.7016050 | 87.0349123 | +0.3333073 |

Mean +0.1453133 pp, 95% paired CI [−0.1521750,+0.4423374]. FAIL lower CI and seed6101 nonnegative. Mean positive, largest domain loss −0.6676621 pp spoken seed6101, footprint and exact runtime parity pass. T225 bytes 88,785 and 88,492. Exact package hashes/config verified, 1,048,576 decoded weights per arm, packed/plain token parity on all 285 rows per arm. T224 descriptive mean −0.2541544 pp (6101 −0.3312939, 7103 −0.1770148). No promotion, no official rerun. T226 is now retired, never training data or candidate tuning.

Public report is aggregate only, no corpus text, labels, predictions, private identifiers or binary files. The official T212 80.60% compact challenger remains unchanged; live Pages remain current production until explicit selection.