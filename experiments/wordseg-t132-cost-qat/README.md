# T132 — cost-sensitive genuine 2-bit QAT, fixed dropPairs feature set

Fixed train-only v11 trusted hard-S feature matrix, SHA b223fb46d08a42a0a385eee9da240eea3354f2d436c1264d3768173d50c68b06, 291,820 legal trusted positions, 74,622 positive and 217,198 negative. No data, hash table or runtime changes. 31 static features (T130 dropPairs), 2^18 buckets, same 4 signed codebook levels [-127,-32,0,33], exact zero, fixed scale .01432486979788792, zero-init, seed 6101, 8 epochs, 2,334,560 row updates per arm.

Predeclared unweighted BCE (zeroBase), 1.2 relative negative weighted BCE (neg120), 1.2 relative positive weighted BCE (pos120). Weights normalized to mean 1 over train-only counts: neg120 (1.04452, .87043), pos120 (.951346, 1.14162), in neg,pos order. At every update the actual quantized forward is used; gradient g = (sigmoid(z)-y) * classWeight, AdaGrad STE, same regularizer and immediate quantization as T130. No teacher or float forward. No focal arm, to limit comparisons.

All unweighted control checkpoint weights/config, including ep0, are byte-for-byte identical to T130. All four control fit scores and package sizes exactly match. Fit-only old+T54..T109 and fixed grid [-.6,-.3,0,.3,.6], same objective and threshold selection as T130. No official or held access.

| arm | fit objective | trimmed rANS package | extra cuts | missing cuts |
|---|---:|---:|---:|---:|
| T130 zeroBase ep4 / exact control | 90.07870% | 67,725 B | 345 | 178 |
| neg120 ep4, cap winner | 90.25846% | 67,680 B | 313 | 197 |
| pos120 ep4 | 90.04179% | 67,743 B | 333 | 189 |
| pos120 ep8, unrestricted winner | 90.31721% | 74,203 B | 297 | 208 |

Negative weighting yields +0.17976 pp at matched 4 epochs, same threshold -0.6 and 45 B smaller package: −32 extra cuts, +19 missing cuts; 455 exact rows vs 452 control. The cost tradeoff is appropriate for an over-splitting model, but not every cohort improves (T55 −3.17 pp, T84 −1.48 pp, T109 −1.11 pp). Fit-only modest improvement is not yet generalization evidence. Positive weighting at same epoch does not beat control and fails cap by 18 B; its ep8 improvement is over budget. No official/held selection.

All 12 compressed checkpoints restore exact weight SHA. Three selected checkpoints have exact prediction parity across all 785 frozen fit texts. See packed-parity-aggregate.json for train feature/runtime parity. Reproduce using authorized private inputs: bash train.sh; python package.py; node evaluate.mjs; python pack.py; python trim.py; python finalize.py; node verify.mjs; node parity.mjs packed; python comparison.py. Do not publish private features or texts.
