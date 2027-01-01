# T44 — fold four expert tables into one
Arithmetic mean across the four original residual expert INT8 tables, rounded to integer then fixed-width 2/3/4/8-bit codebook; no softmax router, one table of 32,768 coefficients (not four). T41 2-bit packed base or T36 3-bit packed base, fit-only threshold selection. 
| frozen arm | raw B | Word F1 | ms/100 |
|---|---:|---:|---:|
| fold-base2-expert2 | 310,481 | 79.4582 | 19.696 |
| fold-base2-expert3 | 314,582 | 79.8835 | 19.468 |
| T25 | 1,252,981 | 80.6304 | 25.126 |
Second arm highest fit objective, first smallest fit-qualified. No official data in quantization or threshold selection. One residual table and faster runtime preserves nearly the 358 KB T41 score.
