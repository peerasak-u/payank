# Cross-fitted distillation (T184, T185, T188)

Research only; no new held/official evaluation or promotion. Same own 375,138 training feature positions, hard 17,544 social positions unchanged, matched 3-bit QAT p06/epoch4/threshold, seeds 6101 & 7103. Both T184 controls reproduce T176 exactly.

T184: reconstructed 11,603 rows with all 357,594 old-prefix positions matching labels and 41 features, grouped into 10,349 disjoint groups by available family keys, exact normalized duplicates and Jaccard ≥.8 trigram near-duplicate links; three disjoint folds. Upstream document IDs unavailable, so group separation is limited to these criteria. Teacher training only on each fold's complementary rows, held-out train-row teacher hard agreement 97.517%. Fixed 0.2 blend, T184 historical-fit changes −0.00915/+0.22536 pp, mean +0.10811 pp. Exact stored packages 52,127/52,012 vs T176 53,844/53,734 B. Warm runtime similar. Mixed seeds and small mean; no promotion.

T185: same exact OOF teacher probabilities, larger fixed .4 and .6 weights hurt historical fit consistently vs .2 (mean −.63665/−.68765 pp). .4 shrinks to 46,863/46,724 B; .6 to 42,481/42,445 B. No promotion.

T188: upgrade OOF training-only teacher precision to 3 bit, identical folds/sample updates and .2 weight. Teacher hard agreement 97.517→97.675%; student mean historical-fit +.02282 pp, inconsistent seeds (+.08446/−.03882). Size increased slightly to 52,593/52,403 B. No promotion; stop this direction.

All reported arms pass exact dense weight decode and packed/plain parity (785 historic diagnostic rows), cap 60,219 B. These are fit diagnostics, not official or independent generalization metrics. Source and numerical aggregates only, plus representative research packages. No private training records, raw matrices, fold assignments, labels, targets, predictions, or evaluation records. Readable numeric summaries contain all arms and score totals; their original full-aggregate hashes are recorded. The detailed originals remain local.
