# Payank T36 — direct packed low-bit weights
T25 strict dictionary-free baseline, post-training codebook quantization of its frozen INT8 shared backbone, four residual experts and router; 2–7-bit global integer codebooks optimized on weight value counts only, no corpus data. Direct random-access bitpack reader: each lookup reads packed bits and indexes a small Int8 codebook, never expands the weight arrays. The abbreviation MLP is serialized as exact little-endian float64 instead of JSON. No dictionary or new data added. 13 variants including 8-bit exact numerical control. 
Threshold selection on 165 independent fit rows only (frozen before 174 independent held and official), 0.5 source macro + 0.5 micro. Smallest within 0.5pp combined objective and within 0.75pp each component is 3-bit all; highest fit objective, tie to smaller bytes, is 4-bit all. These two were evaluated post-freeze on 40,073 rows / all seven OpenThai test sets; no official data used for training, quantization or threshold selection. Inherited T25 original data audit. 8-bit control matched T25 predictions on both independent sets.
 
| Runtime | Raw package bytes | Independent held source macro | OpenThai Word F1 | Boundary F1 | Warm ms /100 |
|---|---:|---:|---:|---:|---:|
| T25 strict | 1,252,981 | 90.5011% | 80.6304% | 90.6169% | 24.400 |
| T36 4-bit all | 638,458 | 90.8517% | 80.3346% | 90.4811% | 23.883 |
| T36 3-bit all | 488,930 | 90.2939% | 79.7607% | 90.1840% | 26.318 |
| T36 2-bit all | 339,416 | 87.8780% | not scored | not scored | not scored |

T36 4-bit shrinks raw bytes 49.04% and loses 0.2959 official Word F1 points; 3-bit shrinks 60.98% and loses 0.8697 points. Warm speed on same pinned cloud CPU0, 100 sentences / 7146 characters, 3 fresh Node processes × 7 warmed repeats excluding initialization; p95 0.430/0.448/0.427 ms for T25/4-bit/3-bit. This is **actual random-access packed inference**, not gzip storage or a full decoded INT8 weight array. The number of learned coefficients is unchanged. Separately, architecture shrink (fewer coefficients) remains a research direction. Neither Pages default is changed. 
All arm fit and held metrics and frozen file hashes are in results/; selected standalone packages under arms/. Other arms can be regenerated exactly with the reproducible pack script from the prior T25 package, followed by fit-only selection with the original private pinned references. No training/held rows, prediction rows, or exact word identities are included. 
