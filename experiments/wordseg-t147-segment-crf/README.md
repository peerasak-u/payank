# T147 — exact span-length CRF decoder (no promotion)

A distinct inference architecture, not another QAT loss tweak. Freeze T131 zeroSparse-ep2's 31-feature 2-bit unary model and add a tiny semi-Markov CRF. Each candidate span receives one train-only learned scalar according to its number of legal boundary intervals (1, 2, …, 7, ≥8). Every feasible edge is retained, including arbitrarily long words; the last bucket's running prefix maximum provides O(8n) exact Viterbi, and running log-sum-exp provides O(8n) exact conditional partition and gradients. The original non-Thai rule/learned-abbreviation pipeline is untouched.

The training hyperparameters (K=8, ridge=.02, 32 full-batch Adam updates, LR=.08, all-zero start, fixed pretrained threshold) are constants in trainer.mjs defined before training. preregister.json records them and the historical-fit evaluation procedure. Training source T121 own-train is validated partition='train'; reconstruction, nested S/L checked; all runs touching either task's masks or unrepresentable cuts excluded. Source SHA recorded. No randomness, so seed variance is not introduced by the decoder optimizer; no claim of robustness to alternate pretrained backbones. No new data.

- Training: 10,698 own-train rows; 17,937 runs and 255,432 positions; 2,940 masked runs excluded, zero unrepresentable, 1,577 trivial no-internal-boundary runs excluded.
- Train objective: regularized negative log-likelihood/legal position 0.03903125→0.03849467. Coefficients [-.1384,-.1139,-.0488,-.0385,.0368,.0508,.0062,-.0028].
- Package 57,401 bytes total, +665 B vs sparse control (56,736), −2,818 B vs 60,219 cap/incumbent. Weight files unmodified. No dictionary or new lexical features.
- Existing historical-fit cohort only (785 rows, old plus T54–109 fit): matched sparse control 89.75837%, structured 89.75837%; existing incumbent 90.12260%. No demonstrated improvement; likely weak length energy relative to quantized unary score lattice. Do not promote or evaluate sentinel on this result. This null result is evidence against adding this simple architecture unmodified, not against all structured objectives.
- Exact synthetic brute-force decoder (300 cases), exact synthetic likelihood/gradient (80 cases), zero-length score package parity on all 785 historical-fit rows. Warm serial median ms/100: sparse 15.75, structured 15.71, incumbent 16.51; measurement noise, no speed improvement claim.
- Baseline threshold-only grid and cohort/overall metrics in fit-aggregate.json. The structured parameters and threshold were not selected by fit.
- No held, official, T143/144, or reserve labels or predictions accessed. No raw text or predictions exported; no push.

Reproduce with authorized private inputs: node test-decoder.mjs && node test-likelihood.mjs && node trainer.mjs && python package.py && node evaluate.mjs.
