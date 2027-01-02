# T417 readiness-only: PASS (not teacher or candidate result)

Fixed design SHA256 21fcba51b3787572dc834d344f01ddfd0de0358c07bd66d9694c3d87258fbac7. T413–T416 assigned certificate roots fully excluded (1,837/1,495/1,224/1,216; union 5,772), including masked rows. No earlier cert row was parsed/scored; private row split indices used solely for exclusions. Original v13 native representation receipt via T415 immutable full replay/T416 aggregate; remaining 126,139 original matrix positions exact independent label/feature replay. Fresh fixed mod3 split: fit 2,475 roots, cert 1,198 roots. All roots disjoint.

| Source fold | Known fit gaps | Internal M/E/B/S tags (00,01,10,11) | Distinct roots for S |
|---|---:|---|---:|
| 0 | 28,650 | 12,980 / 6,237 / 6,282 / 1,014 | 473 |
| 1 | 28,418 | 13,178 / 6,017 / 6,013 / 1,030 | 487 |
| 2 | 28,433 | 13,107 / 6,026 / 6,053 / 1,037 | 474 |

(Note: tag ordering 00=M,01=E,10=B,11=S.) All three source fit partitions pass ≥20,000 known, ≥1,000 fully trusted internal per tag, ≥200 roots per tag.

| Held original outer fold | Strict cert rows | Strict roots | Long raw-substring OOV against complement fit | Short gold spans |
|---|---:|---:|---:|---:|
| 0 | 363 | 324 | 257 | 1,658 |
| 1 | 350 | 316 | 244 | 1,448 |
| 2 | 352 | 316 | 296 | 1,587 |

Distinct strict cert rows 1,065, all support checks pass. Overall and per-original-fold representation gates passed using immutable full replay receipt. No model prediction/score, no teacher/student fit or soft-label materialization; common-label span support and matched soft-mass/effect challenge remain pre-student gates, not yet measured. Wait for root approval before fitting any new source-only teacher. No old checkpoints, official or retired access, no publication.

Repro readiness: `node readiness.mjs` (fresh output paths only; originals immutable). Safe aggregate and script only, private split membership excluded.
