# T31 same-surface contextual contrast diagnostic (preliminary)

Eight AI-authored ambiguity families (16 contexts) deliberately keep the exact same target surface string while changing the intended segmentation in context. Focal annotation only, with exact endpoint and internal cut checks; common words may have been seen in training. These are illustrative Thai readings rather than verified human gold, and compound granularity can be debatable. Use as a new qualitative diagnostic, not as model selection, training, or official score. Probe identities and predictions remain private to preserve the test.

| Arm | Exact focal /16 | Internal cuts match /16 | Both contexts exactly correct /8 families |
|---|---:|---:|---:|
| T23 | 8 | 10 | 0 |
| T25 | 8 | 10 | 0 |
| T26 source criterion | 8 | 9 | 1 |
| T29 contrast | 3 | 6 | 0 |
| T30 full contrast | 5 | 7 | 0 |

This small probe is deliberately hard and does not measure broad Thai word segmentation. The results suggest additional content-specific contextual evidence is needed; simply recognizing word-like shape is insufficient. A larger expert-checked disambiguation dataset and paired matched replay control should be built from different families before retraining. No official rows or labels loaded.
