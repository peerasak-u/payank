# T161 — frozen two-bit backbone plus sparse INT8 residual

A preregistered fit-only experiment. Base: frozen T131 zeroSparse epoch 2, 31 features, 18-bit hash, unchanged bias, scale and threshold -0.3. The 512 residual coordinates are numeric hash buckets chosen on the same historical training matrix only (hard-S logistic gradient-squared / diagonal curvature+damping); no word identity, dictionary, new reserve, held or official data. Four fixed shuffled AdaGrad epochs with bounded, quantized additive forward, STE and L2 regularization. Selection and hyperparameters were fixed before fit. The exported additive records are 4 bytes each (18-bit little-endian index in 3 bytes + signed int8 delta). Combined scores use the exact original integer-sum scale/bias arithmetic.

| | Frozen T131 | T161 |
|---|---:|---:|
| Package bytes (runtime + assets) | 56,736 | 59,146 |
| Historical fit objective | 89.7584% | 90.1414% |
| Logical dense working weight table | 65,541 B packed | 262,144 B Int8Array |
| Warm CPU median / 100 historical fit rows | 21.426 ms | 21.802 ms |
| Warm wall median / 100 | 18.141 ms | 16.819 ms |

Result: +0.3830 percentage points at +2,410 package bytes (under 60,219 cap by 1,073 bytes). 499/512 nonzero residuals; 4 at ±32. Persistent weight-table RAM increases 196,603 bytes; unpacking and expansion add transient buffers on initialization (not measured RSS). Timing is noisy and does not establish a CPU speed gain. Direct array access eliminates per-feature two-bit code lookup; rANS decompresses once at startup, as in base.

Historical fit count 785, 1,274 Thai runs, 29,027 score positions checked: packaged implementation equals independently evaluated original packed lookup plus map residual exactly at every score. Setting residuals to zero equals frozen base scores and tokens exactly. 81 rows changed predictions. Same original historical fit counts and objective reproduced. Per-cohort aggregate included. No model promotion or claim on new reserve/official performance.

Reproduce using train.cpp and preregister.json with the private training matrix and public frozen base; eval on historical fit only via evaluate.mjs. Private training rows/matrix are deliberately omitted. reference-runtime.mjs is an independent packed lookup implementation with map residual used only for fit parity, not deployment.
