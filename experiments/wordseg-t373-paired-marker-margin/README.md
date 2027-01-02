# T373 — design-only prospective paired marker-margin objective

Wait for new T374 independently authored train-only same-shape positive/negative consensus. Do not open previous held sets, fit alternate confidence thresholds, or alter existing model. Fixed T371 dictionary-free 1,024-bin context feature extractor with no internal literal identity, int8 gate, .90 confidence, no force splits. New objective combines weighted binary BCE on accepted training positions with a fixed soft pair-ranking loss: 0.25 mean_family softplus(1 − (z_pos − z_neg)), plus original L2 lambda .02. Margin one logit unit is a general separation objective and coefficient .25 preserves BCE as primary absolute confidence objective, not calibrated from earlier held output. Old v13 positives non-paired, training fold complements only. Balanced positive/negative class mass; within synthetic domain equal two-dataset contribution, groups equal weight, pair rank same grouped balance. Same fixed optimizer and quantization, no runtime structure change. Predeclared family-disjoint three-fold validation and minimum counts; stop if insufficient. Require positive recovery retention ≥70%, zero added negative merges, all per-fold nonloss before any strict original grouped diagnostic. Existing base false merges are deliberately not split; report absolute negative specificity separately. Further independent prospective safety QA required even if all diagnostics pass. See prereg.json and fit.py; design frozen before T374 labels; no fit happened, no weights/package/scoring. No T367/T364/T362 or official/retired access.

## Fixed expanded-cohort fit completed: synthetic gate FAIL

T370 49 and T374 82 complete pairs, 131 pairs/262 rows total, 131 coarsest groups (same-target-code union checked; no cross-pair exact code matches), all duplicate raw veto and shape consistency checks pass. All paired family minima pass: held 48/38/45 pairs, training 83/93/86 pairs; old train-only original positives186/203/201. All fixed optimizations converged; no variants or confidence changes.

| Fold | Positive total | Base correct | T358 correct | Gate correct | Negative total | Base false merge | T358 false merge | Gate false merge |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
|0|48|38|48|40|48|31|48|31|
|1|38|31|38|32|38|24|38|24|
|2|45|32|45|32|45|26|45|26|
|Total|131|101|131|104|131|81|131|81|

Retained only 3/30 potential positive extra merges (10%, below fixed 70% target), zero NEW negative merges vs base across both pools and folds (avoided all 50 unsafe T358 merges). Absolute specificity unchanged 50/131 (38.17%) because no force splits, exact positive recall 101/131→104/131 (77.10→79.39%). Quantized confidence ≥.90 would approve 29 positives and 2 negatives, the latter already merged by base, hence no added FP. T370 gate gains1/8, T3742/22. Rejected. Compared with earlier T371, changed cohort size/splits and objective are confounded; cannot attribute lower recall to paired term alone. No original strict grouped scoring, runtime packaging or deployment pursuant to gate; no threshold tuning. Private raw 1032B gate files archived for reproducibility; runtime architecture unchanged in principle but no measured new package. No official/retired/T367/T364/T362.

Reproduce node prepare.mjs; OPENBLAS_NUM_THREADS=1 python train.py; node synthetic-score.mjs. Private fold outputs and mapping never publish; code/aggregates only.
