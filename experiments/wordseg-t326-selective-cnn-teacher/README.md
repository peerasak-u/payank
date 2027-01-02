# T326 — selective contextual training teacher (reject)

## Fixed procedure

Keep original T278 b20 weighted/distilled QAT student, 31 feature slots, 3-bit weights, scale .01432486979788792, penalty .06, four epochs, seeds 6101/7103 and threshold -.3. The original T277 long geometry gradient weights are untouched. All original T278 soft targets (.8 hard S + .2 original b18 2-bit sparse teacher temperature-2 sigmoid) were reconstructed and verified byte-exact. This is distinct from the T299 uniform complementary context-probability blend and T323/T324 retained inference experts.

For each held outer k and training-complement score fold a, take predictions only from frozen T308 20-bit hard sparse single-fold crossfit and T324 32-channel int8 CNN single-fold model trained on the third original fold b. Verified single-fold feature/hard-label bytes from M[F==b], exact expected sparse checkpoint updates, CNN fold/seed and fit/sample counts, logits absent from own fit, expected EGC stable finite positions in the other two folds, and no outer k fit/score involvement. The T278 original b18 teacher remains its same outer-specific checkpoint. Only replace the original .2 soft probability with CNN32 temperature-2 probability at finite stable positions where abs raw CNN logit >=1.4, opposite sparse signed margin (b20 raw z+0.3), abs sparse signed margin <=0.75, and CNN sign agrees with known original training hard S. Other soft bytes exactly unchanged. All selected positions correct by the available training S label and contradictory to b20; no test or held gold used to select training positions. No new inference architecture/runtime overhead.

| Seed | Outer0 selected (cut/join) | Outer1 | Outer2 |
|---|---:|---:|---:|
|6101|590 (372/218)|573 (339/234)|531 (224/307)|
|7103|622 (215/407)|663 (310/353)|590 (218/372)|

Every selected target changed, all unselected retained exact prior. Six weighted b20 fits completed. Same strict 8,445 zero-mask original-gold rows / 7,513 roots / 3,933 wholly Thai long raw-substring OOV spans. Exact T278 comparator Word and OOV counts reproduced both seeds. No official or retired set read. This is still a reused own grouped OOF diagnostic.

## Results

| Seed | T278 Word F1 (%) | T326 (%) | Delta pp | T278 long OOV (%) | T326 (%) | Delta pp |
|---|---:|---:|---:|---:|---:|---:|
|6101|89.726579|89.707900|−0.018679|57.106534|56.903127|−0.203407|
|7103|89.653031|89.743277|+0.090246|56.191203|58.454106|+2.262904|

10,000 paired source-root bootstrap replicates, mean-seed delta CI: strict Word F1 [−.034482,+.106345] pp; long OOV [+.531777,+1.535882] pp. The long OOV mean improves robustly on this reused diagnostic, but primary T299/T278 gate requires improvement in both seeds; seed6101 regressed. Broad strict gate also fails because seed6101 Word F1 negative and CI crosses zero. Do not full-transfer or promote. Fixed b20 architecture unchanged but actual compressed full-data size not measured. No public weights or data.

Reproduction: `python targets.py`, `bash run-students.sh`, `node score.mjs`, `python aggregate.py` with exact existing private T278/T277/T308/T324 artifacts. Code and aggregates retained separately; source rows, soft targets, logits, group counts and checkpoints remain private. No repo or Pages change.
