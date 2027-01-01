# T162 — per namespace Q6 calibration, frozen T131 zeroSparse ep2

Train-only v13 matrix (324,916 trusted positions), unchanged sparse 2-bit hash table, 31 positive scales optimized using fixed regularized logistic objective. Bias and threshold frozen from T131. 64=unity; Q6 factors range 64–69. Deployed integer precomputed 31×4 coefficient table; no additional dictionary. No model selection or post-fit tuning. Historical pre-T143 fit only; no reserve/held/official.

Reproduce: OPENBLAS_NUM_THREADS=2 python train.py; python package.py; generate reference as direct integer multiplication in otherwise identical copied candidate (replace tab lookup); node evaluate.mjs. training-aggregate.json and fit-comparison-aggregate.json report results. Candidate folder exact total package measured; reference excluded.
