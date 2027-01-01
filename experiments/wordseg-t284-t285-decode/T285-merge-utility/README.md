# T284–T285: decode at the exact-span level

Status: **exploratory diagnostic, no promotion**. T280 remains frozen. These tests reuse the grouped training-source OOF folds; they do not score OpenThai, and they are not independent release evidence.

T284's oracle examines 3,933 wholly Thai long gold spans (>=7 UTF-16 code units), whose normalized surface is absent as a substring in each fold's training complement. Across the two pre-existing nested-distilled T278 weighted students, 1,687/1,723 misses; **zero** have a blocked gold endpoint. Split-only misses 1,332/1,372, and exactly one extra internal cut accounts for 1,173/1,196 misses (69.5%/69.4%). A fixed heuristic expected-span-utility (MBR-style) decoder instead hurt OOV recall by 0.890/1.195 pp; rejected. This suggests looking for false-positive cuts rather than allowing illegal cuts.

T285 trains a 22-feature depth-4 tree to estimate the utility of removing a cut separating two adjacent baseline words, using only margins, lengths, and abstract orthographic counts. Three single-fold hard-label 3-bit students supply nested cross-fit predictions, never fitting/scoring the outer held fold. The proposed rule uses max-utility non-overlapping merges, skips rows containing . or ฯ, and introduces no dictionary. On the same 8,445 strict grouped OOF rows:

| Seed | Overall Word F1 delta (pp) | Long raw-OOV recall delta (pp) | Merges, folds 0/1/2 |
|---|---:|---:|---|
| 6101 | +0.02875 | +0.83905 | 184 / 0 / 0 |
| 7103 | +0.01689 | +0.48309 | 80 / 0 / 0 |

Mean paired cluster-bootstrap 95% CI for long raw-OOV recall +0.05057 to +0.91816 pp (10,000 resamples, 7,513 groups). Fixed gate passes, **but the improvement comes entirely from one fold**. The full candidate fitted on one fixed cyclic cross-fit prediction per training row has no positive-utility leaves, making it a no-op. Therefore don't release it or imply transfer; no new production checkpoint. Public tree JSONs are the actual small learned coefficients/structure for these experiments; the existing T280 base assets remain at the prior commit. The raw fit and diagnostic rows and intermediate student checkpoints are not included in this public repository.

Next: seek genuinely independent natural evaluation and stronger structural discrimination of valid vs spurious cuts. Avoid tuning decision thresholds on these repeatedly used OOF rows.
