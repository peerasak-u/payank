# T35 post-freeze OpenThai diagnostic

Requested after the original T35 archive. Exact frozen arm hashes and all seven pinned input checksums verified before scoring. No refit, threshold adjustment, selection, or model promotion using official results. The hard training/family pool (36,799 rows) and independent fit/held (339 rows) have zero exact normalized overlap and zero contained official full-row matches of length >=32. Standalone JavaScript runtime outputs were lossless; scorer is the existing pinned OpenThai implementation.

| Set | T25 | T35 Base | T35 Geometry | T35 Grammar |
|---|---:|---:|---:|---:|
| tud | 83.2004 | 81.7234 | 81.4542 | 79.1491 |
| pud | 79.0797 | 77.5734 | 77.4358 | 76.2181 |
| ws160 | 81.9467 | 80.6240 | 80.4604 | 77.2905 |
| vistec | 81.0336 | 79.7111 | 79.5481 | 77.9989 |
| bestdd | 81.7037 | 80.0598 | 79.1614 | 77.1533 |
| orchidndd | 80.6250 | 79.0615 | 79.7938 | 79.6055 |
| khm | 76.8240 | 77.0216 | 75.3527 | 72.6929 |
| **Word F1 macro** | 80.6304 | 79.3964 | 79.0295 | 77.1583 |
| **Boundary F1 macro** | 90.6169 | 90.0076 | 89.8286 | 88.8645 |

Word F1 Grammar is 3.4721 percentage points below T25, and 1.8712 below matched Geometry. Grammar loses to Geometry in all seven sets. T25 reproduced its earlier Word F1 exactly. This is a post-freeze diagnostic, not a model-selection dataset. The prior family-held increase in focal recall (82 to 99 / 251) was accompanied by more missing boundaries and worse threshold-independent junction AUC. Across the full benchmark, Grammar has 1,296,203 predicted boundaries and Geometry 1,342,655 against 1,331,485 gold: Grammar misses 166,902 gold cuts versus Geometry 133,292, and has 131,620 extra cuts versus Geometry 144,462. The official aggregate supports the earlier rejection; it does not establish that all structural priors are useless. No weights changed.

The aggregate JSON contains only per-set counts, scores and output hashes; no predictions or training text. Reproduction scripts use the original pinned private partition and frozen packages in the prior experiment layout; set PAYANK_WORKDIR to that root.
