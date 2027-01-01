# T149 train-only CRF prototype: negative, no promotion

Frozen T135 distill-ep2 base (threshold -0.3), two seeded fixed 200-step quantized Adam runs each for unary and pair arms; see freeze.json. This quick screen uses in-sample predictions from the frozen backbone, NOT the original proposal's grouped OOF calibration or structured teacher. Thus it tests cheap conditional decode calibration, not the stronger generalization hypothesis. No T143/T144/T145, official, or other held scoring. No threshold or other tuning after fit.

Training extraction from v13 own-train: 10,698 rows, 329,189 legal positions, 324,916 trusted (matches historical matrix count), 4,273 masked positions excluded by splitting at masks, 24,906 trusted stretches. Zero-parameter decoding equals independent threshold on all 329,189 legal positions. Synthetic exhaustive Viterbi objective parity 1,000 examples.

| Arm | frozen fit objective % | delta pp vs T135 | bytes | warm median ms/100 | p95 ms/sent |
|---|---:|---:|---:|---:|---:|
| T135 | 89.990549 | 0 | 57,255 | 10.406 | .282 |
| zero | 89.990549 | 0 | 58,914 | 10.564 | .294 |
| unary seed6101 | 89.990549 | 0 | 58,914 | 10.860 | .274 |
| unary seed2718 | 89.990549 | 0 | 58,914 | 10.791 | .301 |
| pair seed6101 | 89.990549 | 0 | 58,914 | 11.166 | .298 |
| pair seed2718 | 89.990549 | 0 | 58,914 | 10.587 | .277 |

All six token sequences identical to T135 on every one of 785 pre-T143 fit rows (false/missing cuts unchanged 295/224). Byte tally verified recursively for all five added-head packages, 1,305 B below cap, but 1,659 B larger than T135 for zero observed benefit. Timing uses warmed interleaved rotating 24 rounds, first 100 fixed fit rows / 4,328 chars, not the sequential exploratory timing in fit-aggregate. Median pair overhead +1.7–7.3%; p95 within ±6%. Timing descriptive, no isolated affinity.

Pair calibration reduced in-sample NLL only marginally (0.02758–0.02766 vs unary 0.02785), learned interaction range -4..2 code units = -0.25..+0.125 logit. Unary calibration mainly sharpened the existing margin signs. These effects are too small to change any fit decision. This is evidence that confidence-conditioned CRF trained on *in-sample* nearly separable backbone margins offers no useful correction. It is NOT evidence against OOF sequence-teacher distillation; doing so would require an independent predeclared run, not tuning this arm or reusing current reserve. Reject all T149 prototype packages.

Reproduce: node extract.mjs; g++ -O3 -std=c++17 train.cpp -o train; ./train unary 6101 unary-6101.bin (repeat both arms/seeds per freeze); python package.py; node evaluate.mjs; node parity.mjs; node speed.mjs; node test.mjs. Train sequence binary is private and must not be published. Public aggregate/code only if parent approves.
