# T137 — literal context feature dropout (negative)
Same T131 v13 trusted hard-S data (324,916 positions), 31 active features (dropPairs), b18 exact 2bit from-zero QAT, 8 epochs, zeroBase optimizer/seed. Independently mask only literal unilateral rolling ngram calls 21–30 with probabilities 0.1 and 0.2 at every training example. The same bitmask gates integer forward and STE update, shared hashed buckets stay intact. Features 0–20 remain active. Independent mt19937 seed 1376101; row order RNG seed6101 unchanged. No inverted scaling because deployment integer sum/codebook unchanged. Inference all 31 columns. No new dictionary or labels.

| Candidate | Fit objective | Trim+rANS bytes |
|---|---:|---:|
| T131 zeroBase ep2 (current control) | 90.1226% | 60,219 |
| T131 zeroBase ep1 | 89.4849% | 51,707 |
| T137 drop10 ep1 (best <=60,219 B) | 89.3378% | 52,048 |
| T137 drop10 ep2 (best <=67,725 B) | 89.9403% | 60,645 |
| T137 drop10 ep8 (unrestricted best) | 90.3388% | 75,077 |
| T131 zeroBase ep8 matched control | 90.3256% | 74,761 |

10% dropout has small improvement in late fit (+0.0101, +0.0131 pp ep4/8) not enough to offset size growth; 20% harms each matched checkpoint. Both lose relative to size-fit Pareto. No recommendation to promote; no held/official. We cannot infer literal-context dropout always harms generalization from this single seed, especially not as measured on held data. Strict control at p=0 independently reproduced all 5 T131 checkpoint weights/scalars byte-identical.

No speed claim; no push. Train data/feature matrix private; public-safe source and aggregates only. All 8 rANS restored SHA exact; selected raw/trim fit predictions identical. Score arithmetic precision audit of all 324,916 unmasked matrix positions across each checkpoint showed no threshold decision discrepancy between C++ float and JS double→float, max absolute score difference ≤1.91e-6.

Reproduce: `bash train.sh && python package.py && node evaluate.mjs && python pack.py && python trim.py && python finalize.py && python comparison.py && node verify.mjs && node parity.mjs student && node parity.mjs packed && bash audit-noDrop.sh`.
