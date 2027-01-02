# T415 — constrained BMES short-span teacher
**REJECT** under frozen design 06c265bc2a14a1f9feacfe3b9c3600cec189b40aee1a5d56cd098dd55e9d504d. No student, outer, official or retired data, no tuning, no public weights. T413/T414 remain rejected. New exact root exclusion uses union of previously assigned cert membership including masked rows: 3,332 roots / 3,755 rows excluded before fresh hash; new cert 1,102 distinct strict original rows, 973 paired roots. Native matrix 324,916 exact and original retention unchanged; all six cert pools 715–753 strict rows and 500–572 long OOV; source fit 54,983–56,388 known, all frozen support pass.

Matched original zero-init ordinary teacher training, same feature occurrences/run/known/update budgets, terminal ep2 exact protocol. A uses same J potentials with independent 1–3 UTF16 span locks, plus whole-text independent fallback for dot/ฯ. Synthetic constrained enumeration 2,000 cases max partition1.42e−14 and probability2.55e−15, 48 native synthetic. Original chain 2,000 math cases and replay receipts; packed base byte parity and actual C++/JS parity. Fit-only unlabeled challenge all 5,548 fit rows. A vs I 376–551 free hard changes per source in 280–394 roots; A vs J 309–583 total hard changes across233–393 roots. A vs J only2–9 free hard changes/source; most constraint effects are locked or abstention. 489 fit rows abstain (8.81%). Zero lock, short-span, native fixed violation. Source fit all separability gates passed.

| Actual six prospective source-only cert pools | I | J | A |
|---|---:|---:|---:|
| Word F1 % |81.76257|83.31544|82.71795|
| Long raw OOV recall % |48.12308|52.12308|47.26154|
| Short1–3 recall % |90.35125|90.70038|93.16018|
| Extra cuts |3648|3154|3847|
| Misses |2461|2430|1977|

A−I Word +.95539pp CI[+.62083,+1.29784]; OOV −.86154 CI[−2.24526,+.55940]; short +2.80893 CI[+2.44078,+3.20404]; misses −484. A−J Word −.59748 CI[−.90376,−.29053], OOV −4.86154 CI[−6.11200,−3.60635], short +2.45980, misses −453. A meets original all-pool metrics in 3/6 vs J2/6. All 20,478 I-predicted short spans exact retained; 356 whole-text abstentions exact, 13,224 token checks. Gate Word vs I PASS, pointwise parity PASS, relative safety pool count PASS; pooled OOV, all pools, Word and OOV retention vs J FAIL. Fixed anchors protect short words and reduce misses but introduce more extra cuts and sacrifice J's OOV gain. This directly demonstrates the tradeoff, not evidence for deployment. No anchor-length sweep, relaxed gate or new scoring. 

Reproduce private only: node readiness.mjs; compile/test anchor and chain; verify matched replay and base receipts; train.sh; quantized parity; freeze teacher terminal checkpoints; node fit-parity.mjs; only when all gates pass node certificate.mjs; OPENBLAS_NUM_THREADS=1 python aggregate.py. Raw roots, splits, matrices, weights, configs, private exact score counts and logs excluded from safe archive. Aggregate outcomes only.
