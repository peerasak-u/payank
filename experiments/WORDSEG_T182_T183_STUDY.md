# T182–T183: confidence distillation and sparse precision exceptions

Negative research results, no release change and no new held or official evaluation.

- **T182:** Source-conditioned 3-bit QAT with confidence discount on 3,756 old-prefix teacher-disagreement positions; exact two matched T176 controls at identical targets/settings otherwise. Seed 6101 historical objective −0.06774 pp; seed 7103 +0.06729 pp; mean −0.00022 pp. Packages 54,007/53,838 bytes, slightly larger than controls. No promotion. Both experimental arms archived, numerical aggregates only.
- **T183:** Train-only comparison of fixed sparse codebook exceptions to matched 2-bit weights approximating 3-bit teacher margin. Across eight matched arms 512 entries reduce numerical margin RMSE from .9392 to .6492, but barely change resubstitution-like boundary F1 (98.4371→98.4379%). At 8,192 entries, byte cost approaches exact full 3-bit without matching its boundary F1. These are training diagnostics, not word F1 or generalization scores. All 40 exact packages verified internally; representative 512-exception candidate archived as research only.

No raw training/benchmark/held labels, per-row predictions, or private feature/target matrices included. Large aggregate numerical JSON compressed losslessly.
