# T317 exact trajectory + matched low-LR suffix — reject

T316 heterogeneous silver had strong blind QA and a repeat-control improvement, but appended data perturbed the *whole* from-zero shuffle. T317 isolates the incremental influence: reproduce the six original T274 b20 hard-S, 3-bit-QAT training trajectories with fixed four epochs, learning rate .08, sparse penalty .06, scale .01432486979788792, two seeds, original grouped folds. All 48 original checkpoint files (ep0/1/2/4 binary and config for 6 fold/seed combinations) are **byte-identical**. Clone exact latent weights, per-feature AdaGrad accumulators, quantized code indices, bias/accumulator, scale/accumulator and scalar bookkeeping. Create one suffix permutation from the exact terminal RNG state and reuse that permutation independently for both matched branches. Process once only the 5,000 suffix-position rows at .02 learning rate; no base replay and no model architecture or inference change.

Use the frozen T316 new versus repeat matrices, no new source or label selection. Input checks: baseline prefix identical byte-for-byte; exact matched SHORT and LONG labels and hard targets; every suffix 2,500 positive cuts and 2,500 negative joins (the original source LONG label is join). The source is train-only CC BY-SA VISTEC-derived conservative SHORT silver; retain it privately. Suffix permutation hash same for both arms, exact update count verified. New suffix final changes 199–257 QAT codes (versus 358–432 for repeated suffix); online training agreement already 100% on all six new suffix passes. This is reinforcement of high-confidence positions rather than direct correction of existing wrong decisions.

Actual rANS runtime packages built from all 12 suffix checkpoints. All decoded packed weights identical to direct weights and all packed/standalone/direct tokenizer outputs and independently recomputed margins verified on the original held own-source rows. Strict whole-word eval on 8,445 zero-mask texts, 7,513 original groups, 3,933 long wholly Thai raw-substring-OOV gold spans; baseline totals exactly reproduce T274. Reused own-source grouped OOF diagnostic, not independent or official benchmark evidence.

## Results

| Seed | Base Word F1 (%) | Repeat (%) | New (%) | New − repeat pp | New − base pp |
|---|---:|---:|---:|---:|---:|
|6101|89.748428|89.549614|89.651147|+0.101533|−0.097281|
|7103|89.661561|89.456265|89.541019|+0.084754|−0.120542|

| Seed | Base long OOV (%) | Repeat (%) | New (%) | New − repeat pp | New − base pp |
|---|---:|---:|---:|---:|---:|
|6101|59.801678|53.902873|55.225019|+1.322146|−4.576659|
|7103|56.623443|53.648614|54.462243|+0.813628|−2.161200|

Mean paired group-bootstrap 95% CI (10,000 replicates):
- New minus repeat: Word [+0.044703,+0.142692] pp; OOV [+0.698391,+1.450950] pp.
- New minus exact base: Word [−0.188380,−0.028957] pp; OOV [−3.953149,−2.797550] pp.

New predicted spans rise +1,268/+614 vs unchanged base; repeat +1,689/+893. This balanced suffix's cut rate (50%) differs from original training distribution and both arms appear to induce extra cuts. This is descriptive, not approval to fit a different rate against these held results. Actual stored new runtime packages 87,875–88,826 bytes, repeat 87,963–88,907 bytes, 1,048,576 decoded bytes each. **Reject both suffix transfers; the relative advantage of heterogeneous silver does not justify replacing exact baseline.** No official/retired/diagnostic supplemental data or benchmark scores used during training, selection or evaluation; no deployment.

Safe reproducibility: README.md, prereg.json, verify-input.py, input-aggregate.json, train.cpp, run.sh, stage-aggregate.py, stage-aggregate.json, pack.py, unpack8.mjs, pack-aggregate.json, score.mjs, parity-aggregate.json, aggregate.py, result-aggregate.json. Keep matrices, raw logits/group counts, codebook packages and suffix checkpoints private, as requested for this diagnostic.
