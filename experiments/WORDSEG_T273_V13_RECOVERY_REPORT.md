# T273 — v13 checkpoint recovery (2027-01-02 ICT)

The exact T212 88.6 KB model is not recoverable from the currently verified durable artifacts. Its published score remains a historical result, not the score of a replacement. The existing T131 web deployment is unchanged. The surviving v13 training archive has 10,698 training-only rows and reproduces the original 324,916-position feature matrix byte-for-byte (86.61% of T197's 375,138 positions). The T157/T164 annotated suffixes are not available.

## Fixed recovery experiment

- Freeze the archived v13 train-only rows; both-label masking and the original extractor reproduced exactly. No official benchmark data or retired holdout used.
- Reapply T184 grouped cross-fitting (9,445 groups; three folds), 2-bit two-epoch teachers, then 80% hard + 20% out-of-fold soft targets, fixed temperature 2. Cross-fitted teacher agreement with historical hard labels: 97.41%; this is not a word segmentation benchmark.
- Reapply T197 b20 3-bit QAT, seed 6101, fixed penalty .06, four epochs, threshold -.3; no hyperparameter sweep.
- New candidate T273 stored Node package 81,175 bytes, including a 71,790-byte rANS weights asset. All 1,048,576 decoded weights matched the raw checkpoint. Exact token roundtrip and packed/direct parity on all 10,698 training raw texts; 329,189 legal boundary scores matched exactly. These are implementation checks, not generalization.
- Full model checkpoint and reproduction metadata retained privately; public archive is this aggregate report only. No new official result, no promotion, no new page claims.

Next: prospective independent natural source evaluation, separate from the official benchmark, with consistent annotations and frozen candidate identity. If recovery is rebuilt further, checkpoint actual weights and data privately before ending the turn or attempting public release.
