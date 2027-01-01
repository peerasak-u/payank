# T40 — block-local codebooks
18 arms, 2- and 3-bit base, blocks of 128/256/1024 weights, integer codebook per block from weight-only or train-activation/sensitivity weighted histograms; fixed original 3-bit experts/router. Each lookup directly indexes a packed code and block-local codebook; no full expansion. Same pinned T26 feature/teacher train pool; fit-only threshold/arm selection. 
| selected arm | raw bytes | OpenThai word F1 | boundary F1 | ms/100 |
|---|---:|---:|---:|---:|
| block-2-10-0 | 362,414 | 78.3448 | 89.5110 | 26.067 |
| block-3-7-1 | 554,925 | **80.4919** | 90.5680 | 28.101 |
| T25 | 1,252,981 | 80.6304 | 90.6169 | 25.100 |
Second arm is best fit objective; 55.71% smaller, 0.1385pp below original T25. No official training/tuning, no Pages changes. Raw package sizes include code. Dedicated 100-sentence speed test as T36. 
