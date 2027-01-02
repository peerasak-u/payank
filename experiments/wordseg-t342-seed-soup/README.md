# T342 — equal-seed soup stability diagnostic

## Fixed procedure

T341's independently frozen natural-data nested-training arm showed opposite seed effects. Rather than selecting the lucky seed, average the two preexisting terminal checkpoints (seeds 6101/7103) **within each original outer fold and for each arm independently**: T278 base, T341 repeated-data control, T341 new natural data. All parents have the same 20-bit hash table, 31 features, exact scale and eight-level 3-bit codebook. No training, no held tuning, no selection among seed values, no change to grammar or decoder threshold −.3. Two predeclared representations:

1. **Exact mean:** signed int16 sum of original per-bin integer levels, half original shared scale, arithmetic mean bias. Algebraically average the two original raw logits before Float32 rounding. Generalized rANS format encodes unique sum levels/frequencies and preserves all bytes; actual alphabet14–15 levels in these folds. Integrated experimental exact runtime uses same original feature sum, grammar, abbreviation and non-Thai handling.
2. **Rounded mean:** fixed nearest original 3-bit sparse code level to the arithmetic mean (ties smaller absolute magnitude, then lower signed level). Original scale and arithmetic mean bias; existing native runtime/8-level rANS unchanged. No post-inference quantization fit.

All 18 packages actually packed and verified: independent decode equals full dense array, every entry recomputed from both parent arrays and prospective rounding rule; every held legal native gap score equals independent feature integer sum (329,189 per arm/representation), exact mean also equals original two-logit arithmetic average pre-Float32 within numerical tolerance. All 10,698 rows per arm/representation original native/packed/plain token equality and lossless text roundtrip verified. Evaluation remains reused own-v13 original grouped diagnostic, 8,445 zero-mask rows, 7,513 source-root clusters and 3,933 long wholly Thai raw-substring-OOV spans; no official, retired or evaluation-only independent set opened.

## Results

| Representation | Matched base Word F1 (%) | Repeat control (%) | New natural data (%) | New−base pp | New−repeat pp |
|---|---:|---:|---:|---:|---:|
|Exact|89.940122|89.970419|90.012467|+0.072345|+0.042048|
|Rounded|89.462726|89.448871|89.743277|+0.280551|+0.294406|

| Representation | Base long OOV (%) | Repeat (%) | New (%) | New−base pp | New−repeat pp |
|---|---:|---:|---:|---:|---:|
|Exact|57.004831|56.114925|57.335367|+0.330536|+1.220442|
|Rounded|54.538520|56.369184|59.191457|+4.652937|+2.822273|

10,000 paired source-root bootstrap resamples, fixed seed34201:
- Exact Word CI vs base [−.078190,+.223251]pp and repeat [−.104906,+.186104]; OOV vs base [−.685719,+1.358168], repeat [+.177610,+2.258177]. **Exact gate fails**. New/repeat exact folded packages also exceed 100,000B.
- Rounded Word CI vs base [+.114352,+.453678]pp and repeat [+.124530,+.465363]; OOV vs base [+3.485027,+5.815227], repeat [+1.697083,+3.966077]. **Rounded gate passes:** new outperforms both matched averaging controls, all package sizes below cap. This is a prospective fixed rounding/data comparison, not lucky-seed selection, but reused own group data do not establish independent broad performance. Rounded new absolute Word F1 is only +.0535pp above the mean of the two original unaveraged T278 seed diagnostics (89.689805%); strong relative gain is vs identical rounded controls/OOV and size. Exact mean new has higher absolute F1 but no robust matched-comparator improvement and exceeds cap. Do not pick representation against official result; a new full-data candidate, independent validation and authorization are separate work.

## Stored capacity and runtime

Actual six-file fold package stored bytes:
| Rep | Base | Repeat | New |
|---|---:|---:|---:|
|Exact|91,736–92,384|102,908–103,978|102,616–103,098|
|Rounded|53,898–54,786|60,667–61,447|60,161–60,770|

Exact generalized rANS stores 82,280–94,527B streams and decodes to 2,097,152B signed int16 weights; compressed runtime 5,220B (+64B vs original). Rounded streams 44,507–52,061B, 1,048,576B decoded int8, original 5,156B Brotli runtime. New rounded exact-to-original code-space mean absolute error .4903–.4956 units per bin (including unused zero bins), fixed rounding criterion, not calibrated. These are subset-trained fold packages; full-data model compressed sizes may differ. Exact int16 research only.

Warm integrated native Node tokenizer on 100 fixed own-source raw fold0 rows (15 alternating rotations after 5 warmups) for new arm: medians original 6101 55.724ms, 7103 54.957ms, exact 64.306ms, rounded 63.966ms. Timing includes roundtrip assertion, excludes load, noisy shared CPU, not extrapolated user-device performance. No added neural runtime.

Reproduce `node prepare.mjs`, `python pack.py`, `node score.mjs`, `python aggregate.py`, `node speed.mjs` using frozen private T278/T341 checkpoints. Code and aggregate reports separate; all weight/row/group-linked data private, no publication or GitHub Pages change. T341 new natural-data derived license obligations remain unchanged by averaging. No official evaluation performed.
