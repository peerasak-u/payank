# T482 — cross-group gradient conflict diagnostic rejected
Exact T449 historical FIT matrix/weights reconstructed: 55,243 hard gaps in 1,821 rows/1,610 roots; frozen ep4/16 checkpoint hashes matched. Both fixed seeds, no held/official data or new fitting. Measured weighted logistic data gradient at quantized checkpoints, minus no regularization term; repeated feature occurrences counted. Sixteen within-bucket random group assignments preserve each bucket's A/B counts.
| Seed / epoch | Actual cross-group cancellation / all occurrence mass | Null mean | Actual / null | Within-group cancellation | Between individual slots |
|---|---:|---:|---:|---:|---:|
| 6101 / 4 | 0.921% | 1.086% | 0.848 | 40.872% | 2.502% |
| 7103 / 4 | 0.959% | 1.109% | 0.865 | 41.670% | 2.634% |
| 6101 / 16 | 0.759% | 1.241% | 0.611 | 50.245% | 2.099% |
| 7103 / 16 | 0.754% | 1.250% | 0.603 | 51.500% | 2.075% |
Despite ~18% absolute residual gradient mass touching cross-group shared buckets, cross-group signed cancellation was below 1% total occurrence mass and below random bucket-preserving assignment. The preregistered ≥10% and ≥1.25× gate failed both seeds; no structural/literal isolation fit from this result. This is a local FIT-only gradient diagnostic, not held Word F1, causality, proof collision harmless, or a recommendation to reduce gradient cancellation during ordinary optimization. No model release or official scoring. Only code and aggregate data published.
