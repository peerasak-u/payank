# T131 — corrected-data genuine 2-bit QAT, 31 features
Identical T130 from-zero QAT recipe with T122 corrected v13 strict trusted hard-S matrix (324,916 positions), b18 (262,144 coeff), seed 6101, same optimizer and 8 epochs. T130 used v11 291,820 rows; T129 used v13 but all 41 features. Two arms as T130 (zeroBase penalty 0, zeroSparse .03). Static specialization skips literal bilateral rolling hash feature columns 31–40 in runtime, as does the forward and STE training loop. No new dictionary or postprocessor changes.

| Candidate | Fit objective | Exact trimmed package |
|---|---:|---:|
| T117 control | 89.9059% | 69,034 B |
| T129 corrected all41 best within current cap | 89.9949% | 64,817 B |
| T130 v11 dropPairs best under cap | 90.0787% | 67,725 B |
| T131 corrected dropPairs zeroBase ep2 | 90.1226% | 60,219 B |
| T131 unrestricted zeroSparse ep8 | 90.4670% | 72,835 B (over cap) |

The winner has +0.0439 pp fit vs T130 and is 7,506 B (11.08%) smaller. Compared with T129 same-epoch same-arm, +0.1449 pp and −249 B. The winner is the same under the 69,034 B alternate cap. The v13 vs v11 comparison changes training set composition and quantity, so cannot isolate individual corrections. Comparison aggregates contain matched same-epoch results and all cohort results (including T109). Fit only; test neither official nor held. No speed claim. No push.

Parity: all 8 exact restored weight SHA, selected packages identical raw/trimmed across all 785 fit rows, C++ float intermediate rounding vs JS double-to-f32 <=1.91e-6 with no decision discrepancies at zero or calibrated threshold on 324,916 training positions across each of 8 checkpoints.

Reproduction: `bash train.sh && python package.py && node evaluate.mjs && python pack.py && python trim.py && python finalize.py && node verify.mjs && python comparison.py`. Source matrix private, aggregate artifacts public-safe; no private data or model-training arrays in any public export.
