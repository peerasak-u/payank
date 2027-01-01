# T299 complementary nested context teacher (reject)

Train-only nested OOF comparison on recovered original v13 group folds; same T278 weighted 20-bit 3-bit-QAT student, no inference changes. Context teacher is T208's exact NumPy 64-channel embedding / four residual depthwise dilated CNN blocks (31-character receptive field) / 128-wide pointwise expansion, 73,281 parameters, six epochs, Adam .003, batch 32 per 16-character length bucket. Each teacher fit only one original group fold and then scored the other two; for each outer held fold, its training complement consists only of scores from the third fold teacher and the original nested sparse counterpart. Exact 324,916 feature/label replay, EGC-stable 321,542 positions. Non-EGC labels retain byte-identical T278 sparse targets. 75% sparse /25% context probabilities at temperature two plus original hard-label mix .8/.2. All T278 sparse targets reconstructed byte-for-byte before blending. Teacher context agreement 94.41–94.64%, weaker than sparse 96.66–96.85%; context correct where sparse wrong on 2,878–3,032 positions per outer complement.

| Seed | Strict Word F1 T278 | T299 | Delta pp | Long raw-OOV recall T278 | T299 | Delta pp |
|---|---:|---:|---:|---:|---:|---:|
|6101|89.727|89.713|-0.014|57.107|57.132|+0.025|
|7103|89.653|89.545|-0.108|56.191|55.403|-0.788|

Fixed preregistered gate failed. Mean paired grouped 95% OOV delta CI [-1.015,+0.255] pp on reused own-source 8,445 strict OOF rows, 7,513 roots, 3,933 long raw-OOV gold words. Comparator totals exactly match existing T278 counts. Six student ep4 packages 67,246–68,061 bytes with exact dense decoding of all 1,048,576 weights each. All three teacher and six student checkpoints retained privately. No full transfer, tuning, promotion, external or official evaluation. The result does not disprove complementary teachers generally; it rejects this fixed blend/recipe in the current nested diagnostic.
