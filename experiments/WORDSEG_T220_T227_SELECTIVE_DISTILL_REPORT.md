# WordSeg T220, T224, T225 and T227: targeted data and selective soft targets

All numeric results below are training-only OOF or historical development diagnostics, not fresh benchmark scores. No official benchmark used for training or candidate selection.

## T220: own-source OOV cohort and blind QA
120 newly authored natural examples: 40 fictional loan/entity names, 40 fictional Thai proper names, and 40 contextual rows in 20 paired surfaces. All eighty candidate names literally unseen in 49,777 own canonical training rows; no exact/strict near duplicates. Three independently prepared segmentation judgments, with raw-only blind reviewers, exact reconstruction and S/L nesting verified. Author plus reviewers exact both labels 38/120; both labels exact and all high-confidence 34/120. Whole-pair integrity then removes four unpaired rows, leaving 30/120 full rows: 18 loan, 12 Thai names, zero contrast. Quarantine 90. Disagreements more common in surrounding ordinary context than within entity targets. Do not force agreement.

## T227: partial consensus rather than whole-sentence rejection
Use ONLY all-three identical S/L labels on legal EGC positions; exclude uncertain whole rows and all non-unanimous focal pairs. This recovers 41 additional rows beyond the 30 strict full rows, 71 total (40 loan, 31 Thai names).
- 1,703/1,771 legal positions unanimous (96.16%), mask 68 disagreements.
- All 422 target-internal positions unanimously no-cut; 1,281/1,349 context positions unanimous.
- S0L0 1,226; S1L0 1; S1L1 476. All 14 high-confidence contrast pairs fail focal unanimity; no pair retained.
- 49 rows quarantined. No training on this cohort yet at this report's freeze.

## T224: selective teacher soft targets
Fixed predeclared T223 training OOF mask; 1,398 T208-only high-confidence contextual disagreements against uncertain sparse teacher, versus 272 stricter three-teacher consensus. Keep .8 original hard label and replace only .2 sparse soft teacher signal; unchanged inputs, updates, b20 architecture, seeds and thresholds. Strict consensus derives partly from an external-source teacher and remains private.
| Seed | Baseline historical F1 | T208-selective F1 | Baseline OOV recall (%) | Selective OOV | Selective bytes |
|---|---:|---:|---:|---:|---:|
| 6101 | 91.9728 | 92.0693 | 60.27 | 61.60 | 88,718 |
| 7103 | 91.6144 | 91.7816 | 58.40 | 59.20 | 88,591 |
Strict consensus F1 deltas +0.0104 and −0.1131 pp. T208-only consistent small development gain, exact archived baseline and runtime parity verified, no fresh held.

## T225: combine reviewed hard labels and selective soft targets
Exactly 45 independently reviewed compound SHORT corrections (T222) plus 1,398 T208-only replacements (T224), zero overlap, exactly 1,443 target changes, all other targets/features/order unchanged.
| Seed | Baseline historical F1 | Combined F1 | Baseline OOV recall (%) | Combined OOV | Combined bytes |
|---|---:|---:|---:|---:|---:|
| 6101 | 91.9728 | 92.0232 | 60.27 | 61.33 | 88,785 |
| 7103 | 91.6144 | 92.0428 | 58.40 | 60.27 | 88,492 |
False cuts/missed: 267/148→260/150 and 254/171→247/165. Exact archived baseline and isolated development scores reproduced. Exact decode and runtime parity (785 rows and 18,714 legal scores for each candidate). Both seeds improve historical F1 and OOV recall, near 89 KB. No claim of official improvement.

## Prospective independent gate
Primary T225 paired seeds vs original same-seed T197; T224 descriptive only. Deployment seed 6101 fixed before evaluation. A fresh independent raw reserve is planned; candidates frozen before annotations. Gate: mean paired Word F1 increase, paired document/row-cluster bootstrap lower 95% bound >0, both seeds nonnegative, no domain regression >1 pp either seed, <=100 KB and exact package parity. No further official evaluation until gate passed.

No raw text, annotation, prediction, private identifiers or hashes, or binary assets included. T212 remains best verified compact challenger; live production unchanged.