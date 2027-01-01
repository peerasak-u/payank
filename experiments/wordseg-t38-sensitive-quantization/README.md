# T38 — activation-sensitivity codebooks and sparse exact numeric residual
Retains original T25 full dimension. 19 frozen variants using 2/3/4-bit integer codebooks. Weight optimization counts activations and logistic sensitivity of T25's centered boundary score on T26 training-only features (1,272,941 aligned positions), no official data. Histograms uniform, square-root sensitivity, direct sensitivity or square-root activation count. Some variants put exact numeric weights at the largest sensitivity-weighted quantization errors using a two-byte per-block offset table and packed numeric index/value entries; this is not a word dictionary. No INT8 full-table expansion. Exact binary abbreviation MLP and original frozen T36 packed experts/router.
Fit selects smallest qualified q2-sqrt-x0 and highest objective q3-near-x8192, no subsequent benchmark-driven choices. 
| Runtime | Bytes | Independent held source macro | OpenThai Word F1 | Boundary F1 | Warm ms/100 |
|---|---:|---:|---:|---:|---:|
| T25 | 1,252,981 | 90.5011 | 80.6304 | 90.6169 | 24.147 |
| q2-sqrt-x0 | 357,854 | 90.351 | 77.8586 | 89.2578 | 24.667 |
| q3-near-x8192 | 514,419 | 90.861 | 79.8907 | 90.2972 | 30.258 |

Both improve size substantially but miss 80; sparse correction pays additional runtime lookup cost. No promotion to Pages. Source and aggregate output only. Reproduction requires prior T36 package/workdir, T37 teacher output and pinned T26 training feature cache; no input rows or prediction material published.
