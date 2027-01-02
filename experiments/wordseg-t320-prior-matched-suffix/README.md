# T320 prior-matched suffix — reject

T317's balanced 50%-cut suffix caused extra cuts relative to the original 25%-cut hard source, even though new heterogeneous silver beat class-matched repeats. T320 preserves exact T317 architecture, suffix data, optimizer, learning rate .02, fixed scale/sparsity, and suffix permutation. Reproduce all 48 original ep0/1/2/4 T274 checkpoint binaries/configs exactly, clone the original latent/AdaGrad/code/bias/scale state, and apply one 5,000-position matched suffix pass. The only change is multiply the logistic gradient by the fixed class-mass ratio from each original hard-S complement: pCut=25.2157–25.4679%, cut weight 0.504314–0.509359, join weight 1.490641–1.495686, mean weight 1 on each 50%-cut suffix. These reweighted gradients feed the ordinary AdaGrad bias and feature updates; latent regularizer unchanged; no threshold change or held adjustment.

Input exact baseline prefix, matched S/L and hard labels verified. Both suffix permutation hashes also match T317 exactly for each seed and fold. All 12 continuation checkpoints built; heterogeneous new suffix agreement already 100% online; final changed QAT codes 149–196 (matched repeat 252–285). Actual packed, standalone and direct runtime tokenizers agree on every held own-source text; raw code weights and direct legal score parity verified. Strict no-mask original grouped OOF: 8,445 rows, 7,513 roots, 3,933 long wholly Thai raw-substring-OOV gold spans, exact T274 baseline count reproduction.

|Seed|Base Word F1 (%)|Repeat (%)|New (%)|New−repeat pp|New−base pp|
|---|---:|---:|---:|---:|---:|
|6101|89.748428|89.644611|89.685285|+0.040674|−0.063144|
|7103|89.661561|89.631587|89.609529|−0.022058|−0.052033|

|Seed|Base long OOV (%)|Repeat (%)|New (%)|New−repeat pp|New−base pp|
|---|---:|---:|---:|---:|---:|
|6101|59.801678|55.301297|56.013221|+0.711925|−3.788457|
|7103|56.623443|54.513094|55.580981|+1.067887|−1.042461|

Mean paired group bootstrap 95% CI:
- new−repeat Word [−0.040060,+0.060550] pp, OOV [+0.522736,+1.268262] pp;
- new−base Word [−0.124731,+0.007908] pp, OOV [−2.874627,−1.962005] pp.

Compared descriptively with T317, prior-matching reduced extra predicted spans (+998/+314 vs +1268/+614) and reduced OOV loss but did not eliminate either. New runtime package sizes 87,872–88,817 bytes; repeats 87,920–88,868 bytes; decoded dense table 1,048,576 bytes. Per arm 658,378 direct score checks and 21,396 held token checks across 2 seeds. Reject prior-matched suffix, no transfer. No official/retired/supplemental data used. Reused own-training grouped diagnostics only.

Safe reproducibility: README.md, prereg.json, verify-input.py, input-aggregate.json, train.cpp, run.sh, stage-aggregate.py, stage-aggregate.json, pack.py, unpack8.mjs, pack-aggregate.json, score.mjs, parity-aggregate.json, aggregate.py, result-aggregate.json. Keep data/matrices/checkpoints/predictions/group counts private.
