# T37 — genuinely smaller backbone (distillation)
Four table dimensions 2^15, 2^16, 2^17, 2^18, 6 epochs, 2/4/6 snapshots, INT8 and direct 3/4-bit codebook packing; 36 frozen arms. Single 41-feature shared table, no experts or router, unchanged Payank grammar, exact binary shape-only abbreviation MLP. T26 family partition 33,992 training rows, 33,991 with legal positions, 1,272,941 legal positions; T25 frozen teacher margins on these rows only, exact offset parity. The teacher predates the family partition (not a clean teacher family-OOV test). Blend hard tags 65% reviewed / 25% weak with temperature-1.5 teacher probability, source/review weights; C++ AdaGrad, same seed, six epochs. No official data in extraction, training or selection. Fit 165 and held 174 independent text rows. None meets the previous T25 0.5-point combined fit tolerance. 
Diagnostic official evaluation of highest fit objective and highest fit objective below 175,000 raw bytes (frozen before scoring), no tuning or promotion:

| Model | Bytes | Word F1 | Boundary F1 | Warm ms/100 |
|---|---:|---:|---:|---:|
| T25 | 1,252,981 | 80.6304 | 90.6169 | 23.143 |
| T37 soft-18-ep4-q8 | 299,837 | 77.4516 | 89.0238 | 17.320 |
| T37 soft-18-ep6-q4 | 168,782 | 76.0396 | 88.2607 | 16.821 |

This reduces actual coefficient count by about 78% (T25 total base+expert+router 1,196,032 to 262,144), but loss of accuracy is significant. Speed measured three fresh Node processes × seven warm repeats on same pinned CPU, 100 sentences / 7146 characters, excludes init. All fit/held variants and hashes saved; only two evaluated runtimes published. Private feature cache/teacher rows and float checkpoints are not public. Reproduction scripts require prior pinned working layout, PAYANK_WORKDIR, PAYANK_FEATURE_CACHE and T36_PACKAGE, and do not include raw data. 
