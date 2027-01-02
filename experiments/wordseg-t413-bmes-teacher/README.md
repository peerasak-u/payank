# T413 — contextual four-state pretoken teacher
Rejected under frozen safety gate; no student, no outer/official/retired/independent evaluation, no publication, no threshold or hyperparameter changes.

Design copied byte-exact from frozen design SHA256 45e35ed8fd527ae24a92b3ae387cc2fc0f41ae904301ae39b10e23d12bd45c9a. Both teachers allocate 4 b18 2-bit tables, same two-side feature occurrences, run order/optimizer/epochs, same masked hard-S data. Joint teacher uses learned contextual 2×2 unit potential; independent has factored two 2-way heads. Both calculate exact partial-label chain conditional NLL, latent masked gaps, immutable fixed edges, zero init, same native hashing and score arithmetic. Equal parameter allocation does not imply equal effective statistical degrees; interaction is the treatment. No dictionary or new runtime decoder.

## Readiness and exact checks
All prereg support passed: 324,916 original matrix positions byte exact, 329,189 native legal checks. Native permits 3,374 gaps that violate the EGC/Thai-safe restriction; teacher treats these as fixed joins in its own lattice and does not alter the incumbent. 2,102 fixed native run-edge conflicts with gold; incident learnable supervision masked exactly as prescribed. No blocked trusted gold internal cuts; total 321,329 known original positions retained (98.896%). Three actual source-only fit partitions 85,182–88,059 trusted gaps each; all four internal tags >=3,167 and >=1,488 supporting independent roots. Six actual cert pools 1,066–1,098 strict rows, true long raw-substring OOV685–713. Distinct strict cert rows1,624, grouped roots1,454. Original mask exclusions and source family partitions preserved. All cert roots unseen by their actual zero-init teachers; original T341/T342 comparison not run.

Exact T399 student replay receipt checked all48 checkpoint/config files and six latent-state SHA values; fresh original T278 teacher replays matched all36 old checkpoint/config comparisons. Original T342 rounded weights losslessly unpacked exactly 3,145,728 bytes, all3 scale/bias/cutoff configs exact, no old model scoring. Synthetic chain 2,000 cases, 42,192 FD derivative checks max1.77639e-10; exact partition/posterior and factorized BCE checks. Six actual trained teacher arms each frozen ep2, identical run/known/feature occurrences and touched-weight updates within source. 360 C++ vs JS actual quantized fixture runs, 10,050 posterior checks max1.39e-13. Decoder callback source is exact single substitution from native, same frozen abbreviation model; 6,496 zero-base decoder token parity checks and 12,992 actual token reconstructions on source-only certificate.

## Actual unseen-root teacher certificate
| Metric | Independent | Joint | Delta | paired root CI 95% |
|---|---:|---:|---:|---:|
| Strict Word F1 % |84.13600|85.51466|+1.37866|[+1.05610,+1.69513]|
| Long raw-substring OOV recall % |54.44126|56.90067|+2.45941|[+.92910,+3.93653]|
| Short 1–3 recall % |91.86319|92.26097|+.39778|[-.01386,+.80199]|
| Extra cuts |4512|4023|-489|[-595,-380]|
| Missed cuts |3106|2953|-153|[-265,-38]|

Actual six certificate pools (outer excluded, source teacher):
| Pool | Δ Word pp | Δ long OOV pp | Δ short pp | Δ extra cuts | Δ misses |
|---|---:|---:|---:|---:|---:|
|0,1|+1.54401|-1.60584|+3.81016|+132|-219|
|0,2|+1.68855|+2.98720|-.24510|-119|-12|
|1,0|+.73976|+8.27489|-2.21994|-240|+155|
|1,2|+1.53212|+3.25779|-.65776|-138|+10|
|2,0|+.92202|+5.45977|-1.86243|-231|+144|
|2,1|+1.89156|-3.94161|+3.80952|+107|-231|

Pooled Word and OOV gates pass, Word improves all six pools. But every pool fails at least one frozen per-pool OOV/short/miss requirement: source1 moves towards more cuts (hurts OOV), source0 moves towards merges (hurts short/misses), source2 short regressions. Pooled gain cannot override source-specific failures. STOP before student, no deployed package or latency measurement, no distillation/promotional claim. This is a substantial training-representation signal, not evidence that student would retain it or improve official. No weights/labels publish. Any future research needs fresh prereg and new cert, not tuning these failed pools.

## Reproduction (private only)
node readiness.mjs; compile/test test.cpp; verify T399 replay and T278 exact old checkpoint replay; node verify-base.mjs; compile teacher.cpp and bash train.sh; freeze actual teacher checkpoint hashes; compile verify-teacher.cpp and node verify-teacher.mjs; node certificate.mjs; OPENBLAS_NUM_THREADS=1 python aggregate.py. teacher.mjs exact posterior inference only for training-time teacher, not a deployable pipeline. All source data, IDs, run matrices, checkpoint configs/weights, fit logs, grouped counts and private hashes stay private.
