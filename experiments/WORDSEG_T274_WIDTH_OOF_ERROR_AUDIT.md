# T274 — training-source width and error diagnostics

After recovering T121 v13, compare 3-bit b18 vs b20 on exactly the same 3 group-held train folds, hard SHORT targets, fixed 4 epochs, penalty .06, scale and threshold, seeds 6101/7103. No soft teacher target leakage, no official or retired evaluation data, no threshold/seed sweep. Training-only diagnostics, not an external test.

| Width / seed | Trusted boundary F1 | Strict row Word F1 (8,445 full unmasked rows) |
|---|---:|---:|
| b18 / 6101 | 95.3999% | 89.0721% |
| b18 / 7103 | 95.4306% | 89.1971% |
| b20 / 6101 | 95.7452% | 89.7484% |
| b20 / 7103 | 95.6810% | 89.6616% |

b20 improved grouped strict-row Word F1 for both seeds and all three folds per seed; mean +0.5704 pp. Boundary F1 improved +0.3453 and +0.2504 pp. Strict word score includes the same shared fixed abbreviation postprocessor, which may have historical exposure, so this is an internal diagnostic only. Checkpoints retained privately.

## OOF teacher error audit (separate 2-bit teacher, not the student)
Exact original matrix and group-exclusion replay verified; 324,916 trusted out-of-group boundary positions. 4,969 false cuts and 3,447 missed cuts, boundary F1 94.93%. In 99,540 eligible wholly Thai gold spans, 10,241 misses: split-only 3,772, merge-only 5,924, both 545. Long-word recall declined sharply: 1–2 UTF16 units 94.38%, 3–4 93.96%, 5–6 86.98%, 7–8 82.29%, 9–12 74.71%, 13+ 62.49%. The longest bin is more affected by masks; eligibility decreases to 80.91%, so these are conditional diagnostics. Inherited source labels are not independently verified natural provenance.

Next hypothesis: new independently reviewed, non-templated long-word contexts plus adjacent true-boundary counterexamples, with matched same-budget control. Avoid blanket merging and report precision/recall by length. No release or new official score.
