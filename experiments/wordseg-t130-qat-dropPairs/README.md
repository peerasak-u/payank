# T130 — genuine 2-bit QAT with 31 features
Controlled T123 from-zero QAT, same v11 strict hard-S training matrix (291,820 positions, 9,513 rows), b18 (262,144 coefficients), seed 6101, same learning schedule and SGD code except forward/STE loops stop at 31. Two arms (penalty 0 and .03), 8 epochs, 1/2/4/8 checkpoints, same threshold grid. Removes bilateral literal rolling ngram columns 31–40 exactly, using T124 static runtime specialization, not zeroing shared hash weights. No new dictionary, same existing learned abbreviation post-processing. Fit only: same cohorts as T123 including T109.

| Candidate | Fit objective | Exact trimmed package |
|---|---:|---:|
| T117 fixed control | 89.9059% | 69,034 B |
| T123 all41 best under cap (zeroSparse ep4) | 89.9753% | 64,075 B |
| T130 dropPairs zeroBase ep4 | 90.0787% | 67,725 B |
| T130 dropPairs zeroSparse ep8 | 90.2153% | 72,182 B (over cap) |

T130 cap winner improves +0.1728 pp vs T117 and +0.1034 pp vs T123 under-cap fit winner. Same-arm same-epoch improvement over T123 zeroBase ep4 +0.5589 pp, +922 B. The late-epoch benefit is not consistent in early checkpoints, so do not overgeneralize. Old fit declined −0.419 pp vs T117, fresh fit group improved; T109 +2.084 pp vs T117, numeric T57 −2.098 pp. No held/official scores or speed measurements. Do not promote based on this fit alone.

## Integrity
* Exact rANS restoration SHA for all eight packages, raw/trimmed tokenization identity for selected checkpoints across all 785 fit rows.
* Both selected checkpoint runtimes (raw and trimmed) matched all 295,630 legal train positions to independent integer sums and exact Float32 runtime results, including 291,820 exact trusted matrix feature/label rows.
* C++ float intermediate rounding vs JS double intermediate then Float32: <=1.91e-6 absolute discrepancy, zero decisions differed at threshold zero or calibrated threshold across all 291,820 trusted train rows × eight checkpoints. Arithmetic operation order retained; no float-weight forward.
* Feature family and occupancy unchanged from T124: 31 calls (instead of 41), 261,542 occupied buckets. No performance claim absent a timing benchmark.
* Public-safe code and aggregate artifacts only; no train rows, feature matrix, or benchmark examples included. No push.

Reproduction (original matrix private): `bash train.sh && python package.py && node evaluate.mjs && python pack.py && python trim.py && python finalize.py && node verify.mjs && node parity.mjs student && node parity.mjs packed && python comparison.py`.
