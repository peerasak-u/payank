# T153: Joint sequence QAT versus matched sequence-batched BCE

Negative result, no promotion or push. Frozen T135 warm start, same scale, codebook, original -0.3 threshold; fixed two epochs across seed6101 and seed2718. Same v13 trusted train, all 324,916 legal supervised positions from 10,698 rows, split at 4,273 masks into 24,906 sequences. Matrix label order verified against raw-derived T149 sequence records. Each stretch's 31 sparse feature gradients are aggregated before quantized weight updates; control uses independent BCE, treatment exact two-state conditional log-likelihood and jointly updated INT8 pair transitions. Both share run order (same seed), sequence normalization, AdaGrad, code projection, bias updates, package head (zero transitions in control). Current quantized-margin signs select discrete transition bins; gap and grammar-syllable bit come from original raw-derived context. No gradient through bin selection; exact CRF gradients conditional on selected bins, STE through quantization. Fixed protocol in freeze.json. No threshold calibration, reserve/held/official scoring or after-fit changes.

| model | frozen pre-T143 fit objective % | delta vs T135 pp | package bytes | warm median ms/100 | p95 ms |
|---|---:|---:|---:|---:|---:|
| T135 | 89.990549 | — | 57,255 | 10.063 | .260 |
| BCE-6101 | 89.108290 | -.882259 | 58,973 | 10.930 | .310 |
| CRF-6101 | 89.114810 | -.875739 | 58,969 | 10.691 | .302 |
| BCE-2718 | 88.827372 | -1.163177 | 58,983 | 10.719 | .289 |
| CRF-2718 | 88.871632 | -1.118917 | 58,979 | 10.450 | .292 |

CRF paired gains over BCE +0.00652pp and +0.04426pp; mean +0.0254pp, far below a useful gain. All packages within 60,219 cap; larger than T135 and worse fit. Interleaved same-process warmed 24 rounds on first 100 permissible frozen-fit texts, 4,328 characters, no isolated affinity. Pair median overhead vs T135 +3.8–6.2%; p95 +12–16%.

**Meaningful parameters, but not meaningful pair inference.** CRF training learned up to -31..18 quantized pair coefficients (physical -1.94..+1.125 logits), unlike T149 tiny -0.25..+.125 residuals. It altered 44/25 boundaries vs matched BCE on 40/24 respective fit texts and 176/221 vs T135. However ablating each CRF's own learned pair transitions to zero without any refit changed **zero** decisions on all 785 fit rows. The observed small paired gain is exclusively through the altered unary weight training; direct structured decoding contributes nothing on this fit. End-of-train NLL lower for CRF (.03295/.03305 vs .03473/.03486 BCE), not improved held/generalization evidence. Both continuation methods move away from original calibration, despite same threshold; bias drifts toward -.9 from -.548. Do not rescue by threshold selection after observing results. Reject.

## Verification

- Exact log-likelihood gradients: 800 central finite-difference checks, max abs error 3.36e-10. Zero transition CRF reduces to independent BCE, max error 3.55e-15.
- Warm score parity: max 7.63e-7 from Float32 stored margin vs double reconstruction. Final four packaged raw feature score parity exact across all 324,916 trusted positions per arm; rANS restored original codes exactly; zero-residual decoding matches strict threshold at all 329,189 raw legal positions per arm.
- T149 exhaustive synthetic Viterbi test already validates exact maximizing decoder.
- No evaluation records were used to construct, change, or select these arms. Only the unchanged 785 pre-T143 fit texts were scored. No T143/T144/T145/official/other held scoring.

Reproduce: node prepare.mjs; g++ -O3 -std=c++17 train.cpp -o train; ./train (gradient checks only); ./train bce 6101 and both arms/seeds as frozen; python package.py; node evaluate.mjs; node parity.mjs; node diagnose.mjs; node speed.mjs. Inputs private T149 train-sequences-private.bin and v13 matrix; never publish raw corpus/matrix. Aggregates and code retained under this project only.
