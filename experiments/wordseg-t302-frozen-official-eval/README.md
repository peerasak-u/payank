# T302 — T280 frozen official evaluation

On 2027-01-02, the user requested the same aggregate shown on the Payank GitHub Pages benchmark. The already-frozen T280 package (`6c65ac978351d44f7a16edf752815bf7b07d4365`, 81,560 bytes, SHA-256 manifest `0f1ed8e80ddacb148e29b2a4fcc69a46a3b05464b7b8b19512d4773c65d72d78`) was evaluated once on the pinned OpenThai2.0 WordSeg Benchmark 1.0 revision `08fb0d91d870da6ed3acb7bf2a5f676e88697ea0`. All seven test files matched the upstream checksums, 40,073 row IDs and full input round-trips were validated, and upstream `thaiws.py` exact word and boundary counts were used. Macro is the arithmetic mean of the seven corpus-level F1 percentages, not the micro average across all rows. No changes to weights, decoding, thresholds, or test-set-specific mode were made.

| Set | Rows | Word F1 | Boundary F1 |
|---|---:|---:|---:|
| tud | 363 | 80.7505 | 91.5640 |
| pud | 1000 | 78.6936 | 90.9188 |
| ws160 | 160 | 81.5176 | 90.2073 |
| vistec | 10000 | 80.0826 | 90.0128 |
| bestdd | 13072 | 77.8977 | 89.6506 |
| orchidndd | 1747 | 82.4424 | 90.5760 |
| khm | 13731 | 71.9122 | 86.7890 |
| **Average** | **40073** | **79.0424** | **89.9598** |

T280 loses 0.4712 percentage points of Word F1 versus the deployed T131 (79.5136%). It does not meet the ≥81% target. The supplemental natural-source diagnostic is not a substitute for this benchmark. Keep Pages on T131 and leave T280 frozen; do not train or tune against these test rows or scores. T292 has not been evaluated on this official benchmark. No benchmark text, labels or predicted row data are published here. The exact package and aggregate receipt pass the package integrity verifier.
