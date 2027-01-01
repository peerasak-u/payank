# T250/T251/T253: Additional fixed-size substitution and correction transfer

All results are historical development diagnostics, not fresh holdout or official benchmark scores. No T226 reuse or training.

## T250: remaining hard-tail representation redundancy
T247 strict42→41 after one own-train containment exclusion; all retained pass exact/near/family/raw-only overlap audit. 957 legal positions, novel ACTIVE31 feature vectors absent original/T243/T246: 511 S/L00,325 11,12 10. Remaining safe redundant donor cap394, all 00, different raw context but identical active representation and label/target, distinct original rows and retained representative. Protect all399 prior retained representatives and586 earlier substitutions. Fixed round-robin394 new no-cut positions across all41 rows; no positive labels invented, no change class counts, target bytes, order, total positions or training steps. Total980 substitutions. Exact T246 paired controls reproduce byte-identically.
| Seed | T246 historical F1 | T250 F1 | OOV recall before→after | T250 bytes |
|---|---:|---:|---:|---:|
| 6101 | 92.04219 | 92.08847 | 61.3333→61.3333 | 88,729 |
| 7103 | 91.68138 | 91.86775 | 60.8→60.8 | 88,430 |
Mean +.11632 pp historical versus T246, OOV unchanged. Descriptive versus original T197 F1 +.11571/+.25339 pp, OOV +1.0667/+2.4 pp. Exact weight decode and packed/plain 785 rows/18,714 direct score parity. Representation redundancy is not literal raw duplication; effect on frequency weighting may persist. No generalization claim.

## T251: nine prospective SHORT fixes on T246
Exactly T249 nine 00→10 high independent corrections: seven prefix labels change hard component (+.8) while preserving original teacher soft probability, two hard social targets 0→1. Seven LONG-only corrections unchanged for SHORT runtime. No substituted or retained representative overlap. Exact original target reconstruction and control checkpoints.
| Seed | T246 historical F1 | T251 F1 | OOV recall before→after | T251 bytes |
|---|---:|---:|---:|---:|
| 6101 | 92.04219 | 92.14446 | 61.3333→62.1333 | 88,559 |
| 7103 | 91.68138 | 91.83400 | 60.8→60.0 | 88,458 |
Mean +.12745 pp historical, OOV mean unchanged. Exact runtime parity.

## T253: fixed correction transfer to T250
Same nine corrections, zero overlap T250 substitutions/reps. Same target-change set, controls exact. No selection or tuning.
| Seed | T250 historical F1 | T253 F1 | OOV recall before→after | T253 bytes |
|---|---:|---:|---:|---:|
| 6101 | 92.08847 | 92.20132 | 61.3333→63.4667 | 88,599 |
| 7103 | 91.86775 | 91.81177 | 60.8→60.0 | 88,431 |
Mean +.02843 pp historical, inconsistent seeds; OOV mean+.667 pp. Exact unpack/token/direct-score parity. Do not assume additive benefits; preserve original T250 candidate separately if future legitimate new independent reserve. No official reevaluation or production change.

Aggregate only; no raw texts, annotations, predicted labels, private identifiers/hashes or model weights published.