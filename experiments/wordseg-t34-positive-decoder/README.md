# T34 follow-up: positive word grammar likelihood as a segmental path score

The T34 merge-vs-split diagnostic shows the positive-word class's raw abstract-sequence log likelihood is promising for local structural cohesion: compare score of one word to sum for two constituent words, add per-word penalty fitted on T26 candidate-fit. Instead of a normalized word-vs-concat score, this decoder assigns each span its raw mean-stream log likelihood (include EOS) plus that fixed merge threshold. The difference between one and two span scores exactly equals the earlier merge delta minus fixed threshold. A second arm uses the source-origin mixture likelihood and its own fit-derived threshold.

Combine with frozen T25 boundary margins in segmental DP, preserve long baseline edges and lossless mixed text, no runtime dictionary. Predefined coefficients .025–.8; select only on 165 independent natural fit, check 174 held after selection. No official benchmark. Packed word grammar and full origin grammar are frozen T34 weights.

| Decoder | Fit-selected coefficient | Fit macro Word F1 | Held macro Word F1 | Held micro | Held rows changed |
|---|---:|---:|---:|---:|---:|
| Original T25 (fit winner) | 0 | 88.2204% | 90.5011% | 88.4661% | 0 |
| Best nonzero positive-word likelihood | .025 | 88.1571% | 90.7336% | 88.6512% | 2 |
| Best nonzero origin mixture | .05 | 88.2199% | 90.4993% | 88.4924% | 11 |

Positive likelihood gives +0.2325 points held from only two changed rows, but loses on fit; cannot select it after held observation. No promotion, no official score, no optimized runtime claim. This and earlier normalized LLR/geometry-centered DP probes indicate the grammar signal is real on balanced candidate/merge-vs-split tasks but not yet a robust T25 improvement. Next investigate whether the structural grammar can be used as train-time evidence or become an independently selected compact joint segmenter; do not keep tuning against the reused held rows.

Source and aggregate only, weights in sibling T34 archive. No raw rows, candidate identities, benchmark data or predictions.
