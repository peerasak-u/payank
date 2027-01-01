# T48 — actual sub-300 KB runtime by dead-code and binary precision trim
Frozen T45 noexpert-ep1's 2-bit base weights unchanged. Remove unreachable expert/router files and dead grammar-feature functions, unused mixed-script patterns, generic packed reader and redundant configuration; preserve exact score calculation/threshold and other tokenizer. Arm exact-f64 retains exact binary float64 abbreviation parameters; arm f32 serializes only the 1,313 abbreviation parameters as float32. No model training or threshold changes. Both have exact prediction digests matching frozen T45 on all 40,073 rows in the seven OpenThai sets, and exact token parity 339/339 independent rows. This is verified empirical output parity, not a universal guarantee that the narrower float representation can never change a boundary. 
| arm | total raw runtime B | Word F1 (exact prediction parity) | warm ms/100 |
|---|---:|---:|---:|
| exact-f64 | 296,302 | 79.9210 | 18.798 |
| f32 | **291,050** | 79.9210 | 19.158 |
| T25 reference | 1,252,981 | 80.6304 | 24.913 |
F32 76.77% smaller and p95 0.414 ms per sentence, no full weight expansion and no dictionary. 2-bit direct backbone bytes 262,149 (4-level codebook + packed 2-bit indices). All speed tests same pinned cloud CPU/100 sentences/7146 characters, three fresh processes/seven warm repeats. No Pages changes; exact frozen inference artifacts available here. 
