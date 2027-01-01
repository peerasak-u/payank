# T41 — full-margin coordinate teacher
T39 2-bit base warmed start, retain T36 3-bit expert/router. Optimize the full original T25 pre-cut logit by compensating for packed expert/router's measured delta, not merely the base table sum. Aligned 1,272,941 train-only positions. Three target variants: teacher sensitivity, source-weighted teacher, and mild hard-label correction weighted by reviewed status. Four sweeps, ridge 2, 12 frozen arms. Fit-only smallest eligible and highest objective evaluated.
| arm | raw B | Word F1 | Boundary F1 | ms/100 |
|---|---:|---:|---:|---:|
| full-mixed-source-ep2 | 357,850 | 79.2005 | 89.8933 | 26.162 |
| full-teacher-unweighted-ep2 | 357,854 | **79.8929** | 90.2507 | 25.555 |
The selected best-fit arm almost matches 80% with about 71.4% fewer raw bytes; score remains below T25. No official tuning or new dictionary. 
