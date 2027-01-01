# T47 — true smaller factorized hash backbone
Two independent smaller hashed tables sum a representation for each of the 41 original hashed features. Each table size 2^16, 2^17 or 2^18: total 131,072–524,288 coefficients rather than T25's 1,196,032 base/expert/router coefficients. No experts or router. Fit train-only original teacher centered margins by sensitivity-weighted squared loss, AdaGrad with regularization, 6 epochs/checkpoints 2/4/6; INT8 followed by 3/4-bit global codebook packing, no full weight expansion. 1,272,941 train legal positions from T26 partition; no OpenThai in training or threshold selection. 27 frozen arms. 
| frozen arm | raw bytes | Word F1 | Boundary F1 | warm ms/100 |
|---|---:|---:|---:|---:|
| factor-18-ep4-q3 | **231,449** | 79.3162 | 89.9632 | 19.972 |
| factor-18-ep6-q8 | 559,123 | 78.9110 | 89.7833 | 18.909 |
| T25 | 1,252,981 | 80.6304 | 90.6169 | 26.829 |
Smallest independent-fit qualified is 231 KB; highest independent-fit objective is INT8 arm. Low-bit factorization reduces raw bytes 81.53% and actual coefficient count by 56.16%, while preserving OpenThai Word F1 within 1.3143 points of T25. No fixed word or abbreviation dict. Speed on same pinned CPU/100 sentences 7146 chars, 3 rounds × 7 warm repeats. No official tuning or Pages changes. 
