# T323 — 32-channel compact contextual expert capacity check

## Fixed protocol

Increase T304's CNN width from 16 to 32 and expansion from 32 to 64; keep the four residual depthwise 3-tap convolution blocks (dilations 1, 2, 4, 8; receptive field 31), vocab 96, Adam lr .004, batch runs 64, eight epochs, seeds 6101/7103 plus fold ID, identical own v13 training runs and exact existing grouped outer complement for each fit. Numerical gradient max abs error 0.000522, within fixed .002 check. Quantized per layer symmetric int8 before any held inference. All six model fits and held outputs complete. The original T304 16-channel OOF logits are reused, not retrained. No official test/scores or reserved supplemental corpus accessed, no post-score threshold tuning.

Use exact T274 b18 hard sparse baseline, mask 262143, threshold -0.3. Fixed primary convex blend 75% sparse signed margin (raw logit +0.3) and 25% CNN32 raw logit; decode at zero signed margin. Unsupported EGC positions, non-Thai handling, legal grammar and abbreviation handling unchanged. CNN-only diagnostics use the same b18 fallback for both 16- and 32-channel experts, avoiding a confound from original T304's b20 fallback. All arm output tokenizers losslessly roundtrip. Exact baseline T274 word TP/pred/gold and long raw OOV TP/gold counts reproduced both seeds. Strict scores on 8,445 zero-mask rows, 7,513 independent source-root clusters, 3,933 wholly Thai long raw-substring OOV spans. These are reused training-only grouped diagnostics; not independent domain or benchmark results.

## Results

| Seed | b18 strict Word F1 (%) | 32ch blend (%) | Delta pp | 16ch CNN-only (%) | 32ch CNN-only (%) | CNN width delta pp |
|---|---:|---:|---:|---:|---:|---:|
|6101|89.072127|88.926374|−0.145753|73.977163|78.663756|+4.686593|
|7103|89.197120|89.130913|−0.066206|74.857292|80.091269|+5.233977|

| Seed | b18 long raw OOV (%) | 32ch blend (%) | Delta pp | 16ch CNN-only (%) | 32ch CNN-only (%) | CNN width delta pp |
|---|---:|---:|---:|---:|---:|---:|
|6101|57.818459|60.488177|+2.669718|49.555047|53.521485|+3.966438|
|7103|56.292906|59.598271|+3.305365|49.936435|51.461988|+1.525553|

Mean paired source-cluster bootstrap 95% CI (10,000 reps, fixed seed 30401) of primary mixture against b18: strict Word F1 delta [−.214763,+.001002] pp and long-OOV recall [+2.219623,+3.743008] pp. Gate FAILS (negative Word F1 point estimates for both seeds and lower bound). The wider CNN independently learns substantially more short-context information than the 16ch architecture and helps OOV within the mixture, but the fixed blend still harms broadly. No full candidate or automatic promotion, no official comparison.

## Capacity and cost

- 20,257 int8 parameters, 23 float scales (92 bytes): 20,349 bytes expert array payload, vs 6,125 bytes at width16. Six actual research .npz artifacts 26,944–27,251 bytes (ZIP/NPY headers, not deployable pipeline).
- Nominal multiplies/MAC per padded Thai run position: 4×(3×32 + 2×32×64) + 32 = 16,800, versus 4,304 at width16 (input embedding lookup, activation, shift, memory excluded; approximate architectural compute, not measured speed).
- Independently encoded and roundtripped actual six b18 fold hash-table arrays via rANS: 43,794–44,108-byte streams; 262,144-byte decoded table. Actual component sum of baseline plain JS runtime, abbreviation model, config, rANS stream, and raw expert arrays/scales: 82,306–82,620 bytes. Neural inference implementation and loader are not included, and full-data fit would change packed size. This is a plausible sub-100KB capacity budget, **not** a verified shipped model.
- Single-thread dequantized NumPy research forward on 100 fixed own-source Thai runs, 4,151 run positions, 9 alternating repeats: median 13.760ms width16 and 17.245ms width32 (about 1.25× here). Excludes sparse tokenizer, model loading, JS/WASM runtime, actual integer kernels, and packing; not a user-device or production speed claim.

Reproduction in this directory: `python adapter.py`, `bash run.sh`, `node score.mjs`, `python aggregate.py`, `python capacity.py`, `OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python cpu-cost.py` against the existing own-training artifacts. Prereg, extraction aggregate, code, results, capacity and CPU-cost aggregates are safe reproducibility artifacts. Weights, held logits, row data/group counts, and generated runtime stay private pending authorized publication and promotion. This experiment made no repo or Pages changes.
