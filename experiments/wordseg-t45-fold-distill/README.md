# T45 — remove expert layer entirely
Train the 2-bit base directly in code space to approximate original T25 full centered margin, either with T44's folded 3-bit expert residual or with **zero expert**. Offset-aligned teacher targets on 1,272,941 nonbenchmark training positions; ridge 2, 4 coordinate sweeps, same T41 codebook. 8 frozen arms, fit-only selection. 
| frozen arm | raw B | Word F1 | Boundary F1 | warm ms/100 |
|---|---:|---:|---:|---:|
| distill-noexpert-ep1 | 300,988 | **79.9210** | 90.2435 | 18.198 |
| distill-folded-ep0 | 314,582 | 79.8843 | 90.2465 | 19.150 |
| T25 | 1,252,981 | 80.6304 | 90.6169 | 25.126 |
T45 noexpert is smallest eligible, no dictionary, 1,048,576 two-bit coefficients; no experts, no router, binary shape-only abbreviation MLP. It loses 0.7094pp Word F1, reduces raw bytes 75.98%, and is faster on the same CPU. This is a compression tradeoff, not a new overall score champion. 
