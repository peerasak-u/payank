# T346 — temperature-normalized expected exact word span
A single preregistered training-only objective change, not a runtime change. T283 had static nested teacher product risk; T288/289/297 had dynamic smoothmax; here the objective is current student exact-span correctness, normalized by sqrt(n). It is an independence proxy, not calibrated probability. Reused exact T289 balanced sampled gold-S spans and T297 order/STE. Original weighted BCE, teacher soft targets, features, scale and threshold unchanged. No official, retired, independent test or T343 data.

Per span n trainable positions, c_i=sigmoid((2y_i-1)(z_i+.3)), Q=exp(sum(log(c_i))/sqrt(n)). Loss=.5(1-Q), gradient=.5 Q(p_i-y_i)/sqrt(n). Compute all grads simultaneously then aggregate shared hash features and bias, exactly as T297. Empty span control exactly matches original T278 weighted binary/config files at every checkpoint.

## Reproduction
From this directory run `bash run.sh`, `node score.mjs && python aggregate.py`, `python pack.py && node parity-pack.mjs && node parity-token.mjs`. Input paths are existing private grouped training files and fixed T289 span selection. No external data needed. Prereg before fits. Do not tune on reused grouped held folds.

## Results
8445 zero-mask original held training-source rows / 7513 root groups. T278 matched comparator count parity. Strict Word F1 89.72658→89.722998 / 89.65303→89.769594 (−.00358/+ .11656pp; mean grouped 95% CI −.05527,+.16712). Long raw-substring OOV recall 57.10653→59.16603 / 56.19120→62.03916 (+2.05950/+5.84795pp; pooled CI +3.21891,+4.70423). Compared descriptively to T297, word F1 +.02493/+ .04488pp and OOV +3.86473/+6.83956pp. Broad prereg gate fails (seed1 nonpositive, CI crosses). Secondary long OOV gate passes, but no promotion. `result-aggregate.json` field broadStrictGate corresponds to prereg primary, gate is secondary long target inherited scorer.
Six packages 73,880–75,077B; exact every decoded weight. No inference architecture change. No public release, no official score.
Packed-vs-direct token parity exact all 21,396 held train-source raw sequences (both seeds). No text persisted in output.
