# T407 verified-only factor teacher — rejected before student
Conditional trigger satisfied: T406 original coverage still 94.69%, original T403/T404/T406 immutable. Exact verified scope 10,405 rows (T404 lineage +27 fully T406 certified, original masks/tokens unchanged). Excluded293 original rows and all 34,639 natural suffix positions. 308,202 hard S positions (95.2805% original retention), 306,292 jointly trusted =99.3803% WITHIN this explicitly smaller scope, optional4,233. Original-denominator joint coverage94.6900% remains failed, not recast. No source/fold retention fail, S-cut prevalence −.17774pp. New verified-only gate passes.

Independent fixed source-held certificate (root SHA split) verified no root overlap against each actual source teacher; each excluded-outer pool has1063/1089/1056 strict certificate rows,541/575/552 long raw OOV relative to combined fit; optional fit2210/2248/2246. This meets frozen nested support. All 3 source models per arm use matched b18 2-bit features/known criterion slots/row order, zero-init and same two heads, ep2 seed6101. Factor exact joint loss and conditional q masked if L=1, S-only probability chain gradient; 270 synthetic finite difference checks passed. Teacher decoder modified only to supply the checked factor boundary callback; all native independent teacher pre-T25/post-processing parity 6416 tokenizations and174,984 finite legal scores (no deployment). Actual scoring on strict root-unseen certificate only, each source teacher fit disjoint; aggregated across fixed source/outer combinations, root bootstrap10k seed40701.

| Measure | Independent | Factor | Delta | Paired root 95% CI |
|---|---:|---:|---:|---:|
| Word F1 % |84.73738|84.87173|+.13435|[-.15960,+.42516]|
| Long raw OOV recall % |48.60322|51.70455|+3.10133|[+1.60783,+4.60919]|
| Short 1–3 recall % |94.12227|93.20811|-.91416|[-1.24230,-.59160]|
| Extra cuts |5213|4755|-458|[-563,-352.98]|
| Missed cuts |2209|2591|+382|[+286,+481]|

Every pool fails short/missed nonloss; pool2 also Word −.01445pp. Word CI crosses zero. Teacher gate FAIL, no student/direct BCE fit, no outer grouped score, official, retired or independent-held access. No parameter/threshold/epoch reranking, no runtime package or size/speed claim. The factorized teacher yields more OOV recall at cost of extra merges, not deployable evidence. Original incumbent unchanged; T407 rejected.

Reproduce authorized private workflow only: node readiness.mjs; node cert-prepare.mjs; compile teacher-factor.cpp, run --fixture, then factor/independent each source-fold fixed ep2; node teacher-certificate.mjs; python teacher-aggregate.py. No student commands created. Raw scope, root IDs, cert counts, private weights/hashes excluded from any publication.
