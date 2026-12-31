# Runtime engineering diagnostics

S3 independent synthetic long-window check: 18 runs with 95/96/97 and 127/128/129 syllables; stitched vs full padded pass changed token boundaries in 5 cases. Training/inference are windowed; independent dev has zero runs >96 of 3,412, max 44. Do not claim full-context equivalence or long-paragraph timing. No change to S3 frozen weights/runtime.

If independently selected spanWeight is zero, prune the unused length head in a *copy* before freeze (1,300 tensor bytes removed from S3); S3 copy passed full independent dev exact token array parity on all 2,741 texts plus fixed 100. Concurrent interleaved warm median 87.01→72.09 ms. Frozen S3 official result remains for original package, not inherited by unverified variant. Future finishing pipeline runs exact independent package parity before freezing a pruned variant; retains full package on parity failure or nonzero span weight. Actual official audit and inference required for each new package.
