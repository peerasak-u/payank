# T304 compact direct contextual expert — reject fixed blend

## Hypothesis and protocol

Unlike T299, where a context teacher was distilled into the sparse model and removed at inference, this experiment retains a tiny character CNN as an independent contextual expert. A shared 16-channel embedding, four residual depthwise 3-tap convolutions with dilations 1,2,4,8 and 32-wide pointwise expansion produce a 31-character receptive field and 6,033 parameters. Train each held-fold expert on the complement of the original v13 grouped folds (two fixed seeds, 6101 and 7103, plus fold ID; 8 epochs Adam with lr .004; batches of 64 by length). The finite-difference numerical gradient check passed with max absolute error 0.000372. Quantize each tensor to symmetric int8 with one float scale before any held inference. All six models completed training.

Predeclared primary mixture: 75% matched T278 weighted sparse signed margin (raw logit +.3) and 25% CNN raw logit, compared at zero. Exact sparse fallback at non-EGC-stable positions; same Thai legal positions, non-Thai tokenization and abbreviation postprocessing. CNN-only diagnostic uses the same fallback. No post-score sweep, no test-set-specific tuning. Own v13 training-only grouped outer-fold held inference, 324,916 trusted positions of which 321,542 EGC stable. Strict scoring on 8,445 zero-mask rows, 7,513 roots, 3,933 wholly Thai long raw-substring-OOV spans. Baseline T278 TP/FP/FN and long OOV counts reproduce exactly for both seeds. All predicted token strings must round-trip inputs; no official or retired benchmark or supplemental source accessed. Reused own grouped validation is not independent evidence.

## Results

| Seed | T278 Word F1 (%) | Direct mixture (%) | Delta (pp) | Long raw-OOV recall (%) T278 → mixture | OOV delta (pp) | CNN-only Word F1 (%) |
|---|---:|---:|---:|---:|---:|---:|
|6101|89.7266|89.2154|−0.5112|57.1065 → 59.0898|+1.9832|73.9772|
|7103|89.6530|89.0620|−0.5910|56.1912 → 57.5388|+1.3476|74.8573|

Mean paired cluster bootstrap 95% CI (10,000 replicates, fixed seed 30401): Word F1 delta [−0.6678, −0.4308] pp; OOV recall delta [+0.8987,+2.4576] pp. Gate fails decisively on broad Word F1; no full training or deployment. Int8 parameter count 6,033 plus 23 float scales (92 bytes), or 6,125 bytes before metadata/runtime overhead; actual six research NPZ packages 14,548–14,689 bytes with ZIP/NPY metadata, not a verified runtime package. No speed claim or shipped-size claim.

The direct expert can improve long OOV recall but uniform blending hurts the whole-token objective, despite unchanged tokenizer grammar. Broad contextual expertise might still be useful under constrained, independently validated routing rather than uniform blending; do not choose tuning parameters from this diagnostic alone.

Public reproducibility artifacts: prereg.json, extraction-aggregate.json, train.py, run.sh, adapter.py, score.mjs, aggregate.py, result-aggregate.json and README.md. Upstream feature extraction remains the fixed T299 extraction. Expert weights, held logits, group counts, and row data remain private. Runtime adapter is generated locally using the preexisting exact sparse runtime.
