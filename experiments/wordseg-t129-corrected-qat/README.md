# T129 — corrected v13 corpus × true 2-bit QAT

Train-only corrected v13 trusted hard-S matrix from T122, 10,698 rows, 329,189 legal positions, 4,273 either-policy masks, 324,916 trusted positions, S-positive 82,242. SHA-256 c154a90d9afd7fe293b4bb008b320442f6a437ee16cf17fcb204d0cfad90e8e5. No dictionary or external/old labels. The input matrix is private and must not be published.

Predeclared T123 zeroBase, zeroSparse, and warmSparse unchanged. Same b18 and 41 features, fixed codebook [-127,-32,0,33], exact zero, scale 0.01432486979788792, sparse penalty .03; quantized integer forward at every row update, latent AdaGrad straight-through gradient, immediate touched-weight reprojection. WarmSparse uses frozen v11 T114 weights (same original warm start). All train eight epochs, seed 6101, 2,599,328 row updates per arm. Selected checkpoints at epochs 1,2,4,8, not epoch0. v13 contains 33,096 more trusted positions than v11, so this compares corpus versions, not label repair isolated from training mass.

Selection uses same fixed 785-row old + eleven fresh fit cohorts and threshold grid [-.6,-.3,0,.3,.6] as T123; 50% old cohort score and 50% equal fresh cohort average. No held/official evaluation. T117 control fixed score and recalibrated grid identical.

| Model | fit-only objective | actual trimmed rANS package |
|---|---:|---:|
| T117 control | 89.90587% | 69,034 B |
| T123 v11 zeroBase ep1 | 89.89040% | 51,919 B |
| T123 v11 zeroSparse ep4 | 89.97530% | 64,075 B |
| T129 v13 zeroSparse ep2 | 89.98197% | 57,161 B |
| T129 v13 zeroSparse ep4 (cap winner) | 89.99485% | 64,817 B |
| T129 v13 zeroSparse ep8 | 90.02205% | 71,107 B |
| T129 v13 warmSparse ep4 | 90.17242% | 74,747 B |

Cap winner +0.08898 pp vs T117, +0.01955 pp vs T123 same QAT ep4; saving 4,217 bytes vs T117. Near-equivalent v13 sparse ep2 is 0.01288 pp below cap winner, saves another 7,656 B; under cap by 11,873 B. Matched v11→v13 sparse ep2 +0.26096 pp, ep4 +0.01955 pp; zeroBase ep1 worsens -0.65682 pp. No claim of broad generalization or strict isolation of correction quality.

T122 conventional hard-S mix ep4: 89.67610%, equivalent conservative trim 75,475 B; conventional soft85 mix ep2: 90.41123%, 75,441 B (over cap); best cap-qualified T122 hardS teacher ep0 89.50463%, 68,725 B. Those sizes calculated from actual packed source and equivalent measured source trim (not separate verified deployment).

Lossless rANS restoration SHA exact all 12 checkpoints. Six selected or Pareto raw/trimmed output parity on each of 785 fit texts exactly. See comparison-aggregate.json, frozen-fit.json, analysis-aggregate.json, parity-aggregate.json. Reproduce in workspace with source and authorized private inputs: bash train.sh; python package.py; node evaluate.mjs; python pack.py; python trim.py; python finalize.py; node verify.mjs. No official/held evaluated, no push.
