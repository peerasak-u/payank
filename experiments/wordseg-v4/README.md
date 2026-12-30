# Payank WordSeg v4 — tiny learned bidirectional neural context

Research experiment, separate from the production Payank syllable library and prior v2/v3 branches. V3's manually designed bidirectional anchors did not show reliable distant-context disambiguation (0/16 right-only pairs); its best external mean was 78.11% word F1. V4 replaces the rule/hashed-logit model with a **learned convolutional bidirectional LSTM** for Thai character boundary prediction. Payank written syllables become optional learned inputs, not mandatory word boundaries.

## Try it

Node.js 20+ (tested 24.24). The packaged models require no PyTorch, ONNX Runtime, Intl.Segmenter, network, or full word dictionary.

```sh
node demo.mjs "เอกสารฉบับนี้ส่งให้ประชาชนอ่าน"
node demo.mjs --model=char "ภาษาไทยยังมีคำที่ไม่เคยเห็น"
node demo.mjs --model=syllable "ผู้ฟังบอกว่าฟ้าใสจนมองเห็นยอดเขา"
node demo.mjs --model=ensemble "คุณฟ้าใสจะเข้าประชุมหลังจากฝนหยุด"
node test.mjs
node pack.mjs syllable payload/syllable
```

The CLI default is chosen on independent development data, not the official benchmark. Tokens include UTF-16 start/end offsets and preserve every character including whitespace and mixed Unicode. The minimal payload exports a browser-compatible `createModel(config, binaryBytes)` in `runtime.mjs`; `node-loader.mjs` is a convenience module. For the two-model ensemble, `createEnsemble` combines logits. Weight storage is per-tensor symmetric Int8 for learned matrices and Float32 for biases; the JS loader dequantizes to Float32 in memory. On-disk bytes are not peak RAM.

## Architecture

- Thai character IDs (130 slots), two local hashed character trigram contexts (shared 4,097×12 embedding), optional hashed written syllable identities (4,097×12 embedding) and distances to its edges (shared 10×4 embedding). The syllable features use Payank with learned lexicon/context priors disabled. Hash buckets are learned from training examples and can collide; they are **not a full explicit dictionary**.
- 68 input dimensions, width-3 and width-5 convolution (32 channels each), then one two-direction 32-hidden-unit LSTM, followed by a 32-unit projection and one boundary logit. Both directions see context even beyond a local feature window. Character-only disables all syllable inputs; it preserves the identical widths, optimizer, data and seeds. The syllable-only input lookup tables are omitted from the char-only shipped weights. The network is not a POS tagger, parser or semantic LLM.
- All valid character boundaries are scored; spelling prohibits splitting immediately before combining marks or after leading vowels. Payank syllable edges are **soft hints**, not hard cuts. Whitespace and non-Thai runs are handled losslessly. Long Thai runs use 160-character windows with overlapping 24-character context, central stride 112; shorter runs pad to multiples of 16. The Python trainer and pure JS kernel implement the same convolution and LSTM equations, including padding. Quantized-logit parity tests compare their numerical outputs on independent development windows.
- `char` and `syllable` train four epochs independently (148,209 allocated parameters each; char unused syllable/position embeddings excluded from shipping). AdamW on legal boundaries, weighted binary cross-entropy, CPU PyTorch 2.7.1, batch 192, deterministic seeds/epoch ordering. Select the best **quantized** checkpoint and threshold on the independent dev only.
- `ensemble` is a third fixed candidate, a dev-calibrated convex mixture of the two selected quantized logits; it uses no additional training. Its alpha grid (0.25, 0.5, 0.75) and threshold grid are fixed ahead of official evaluation. The official evaluator shares individual logits to produce the three variants without duplicate inference, with parity against standalone calls.

This borrows the general principle of [Typhoon's Khammoon](https://arxiv.org/html/2611.13012v1) (multi-width convolutions and bidirectional recurrent context, orthographic constraints). Khammoon is trained on *morphemes* and follows a different linguistic convention; its 99.2% boundary F1 on its own human-labelled morpheme test is not comparable to this word-level benchmark. We use no Khammoon/BEST/ORCHID training labels or models as teachers.

## Data and evaluation isolation

The data lineage is deliberately based on the **clean** V2 and corrective V3 corpora, not the rejected preliminary V3 ThaiNER variant. No evaluation test sample or label is a training input. `data/lineage.json` records and verifies the regenerated source file SHA-256 hashes of both prior experiments.

- 26,437 prior original V2 authored examples.
- 24,047 independent Thai Wikipedia lines from the separate V2/V3 samples, with Intl.Segmenter weak word-boundary labels.
- 4,500 Tatoeba raw sentences (weak Intl boundaries).
- 4,904 synthetic OpenThai-NER-Corpus supplied tokenizations (weak AI-sourced labels, not validated word gold).
- 7,455 clean V3 original contextual/template examples.
- 2,071 new V4 matched and nonmatched context training examples, generated from 34 held-out-from-diagnostic lexical families: fictional names/brands versus compositional phrases, with some identical immediate contexts and later right-side disambiguation. Weight 1.2. All sources remain independent of the seven OpenThai evaluation corpora; actual exact overlap audited after freeze.

Combined exact-text-deduplicated train: **69,414 lines / 3,611,355 UTF-16 characters**, 133,014 Thai-run windows. Development: **2,265 lines**, partitioned from prior independent dev and 48 held-out lexical-family contrast sentences. Train/dev exact texts disjoint; weak-label categories retain source weights. Checkpoint/threshold selection uses macro-average Thai-run exact-span word F1 across the six development source categories. Dev is a proxy, not official corpus word F1, and some weak labels favor a different word convention. No benchmark data or sealed target labels loaded by the trainer.

New **pre-fit sealed diagnostic**: 87 targets authored before any V4 fitting, including 16 right-context-only pairs identical in prefix and immediate right substring but with later disambiguating context, 20 new names, 15 invented terminology terms, 20 adjacent-word controls. No training contrast family is intentionally reused. A pair passes only when both targets including their edges match the declared word rubric. Ambiguous lexicalized compounds may reasonably admit alternative labels, and this is an artificial hypothesis probe rather than independent human gold. The V3 probes are historical references, not V4 selection data. Exact unseen surface means spelling absent from the combined V4 training text, not absence from pretrained annotators/teachers.

Final external evaluation uses the same pinned [OpenThai2.0-WordSeg-Benchmark](https://huggingface.co/datasets/iapp/OpenThai2.0-WordSeg-Benchmark) revision `08fb0d91d870da6ed3acb7bf2a5f676e88697ea0`, unchanged scorer, 7 sets/40,073 texts. Test files and official metric code are verified by hash. First freeze weights, model-selection/ensemble threshold, sealed diagnostic hash and data lineage; then audit exact normalized train/dev overlap. Fail evaluation if overlap detected. No official benchmark samples, weights from a contaminated model, or benchmark errors loaded by training. Prior V2/V3 scores are historical reference, not blind additional tuning data. No gold/predictions or raw third-party source texts redistributed here. Near duplicates and weak-teacher historical exposure cannot be ruled out merely by zero exact overlaps.

## Reproduction

Frozen models are supplied. For training reproduction, reconstruct source files first (source data retrieval must match pinned snapshot hashes):
```sh
bash repro-data.sh
python -m pip install 'torch==2.7.1' --index-url https://download.pytorch.org/whl/cpu
python train.py
python ensemble.py
node freeze.mjs
node test.mjs
bash repro-benchmark.sh
```
Note: `repro-data.sh` verifies the recovered source/feature hashes against the existing released manifest. V2 Wiki and V3 clean dataset manifests retain document/URL attribution and licenses (Wikipedia CC BY-SA, Tatoeba CC BY 2.0 FR, AI NER CC BY 3.0); live Tatoeba/HF snapshots can change, and reproduction refuses a different hash. No training is necessary to run the already frozen models. CPU numerical training reproducibility can depend on library/hardware; deployed parity and artifact hashes are checked separately.

## Results (fixed post-freeze candidates)

### Independent development proxy

| Variant | Dev macro Thai-run Word F1 | Epoch | Quantized weight asset |
|---|---:|---:|---:|
| char | 83.34% | 3 | 100,832 B |
| syllable | 85.08% | 4 | 150,036 B |
| ensemble | 86.08% | dev-calibrated | 250,868 B |

The same-width recurrent network gains **+1.73 percentage points** on the development proxy when adding Payank syllable input embeddings; the dev-calibrated 50/50 ensemble improves a further point. These are not OpenThai test scores, and the active parameter counts differ by the extra syllable input lookup table. Both individual models trained for the predeclared four epochs; only the dev-selected quantized checkpoints are shipped. The previous experiments are not directly comparable on this new proxy.

### Fresh sealed 87 target cases

| Variant | All (87) | Right-only pairs (16) | Novel names (20) | Novel terms (15) | Separate (20) | Exact-unseen targets (76) |
|---|---:|---:|---:|---:|---:|---:|
| v2 | 34/87 | 0/16 | 4/20 | 1/15 | 13/20 | 26/76 |
| v3-gap | 49/87 | 0/16 | 12/20 | 6/15 | 15/20 | 41/76 |
| intl | 31/87 | 0/16 | 0/20 | 0/15 | 15/20 | 23/76 |
| char | 39/87 | 0/16 | 7/20 | 7/15 | 11/20 | 31/76 |
| syllable | 49/87 | 1/16 | 11/20 | 7/15 | 14/20 | 42/76 |
| ensemble | 54/87 | 1/16 | 13/20 | 8/15 | 16/20 | 46/76 |

A small but real contextual signal appears under the constructed rubric: syllable and ensemble each solve one full right-context pair where the old V2/V3 and Intl solve none. The syllable model handles this name/literal contrast with identical prefix and immediately following context:

- ผู้|ฟัง|บอก|ว่า|ปีกกาง|ใน|รูป|ที่|ถ่าย|ไว้|เป็น|ชื่อ|ทีม|ที่|เข้า|ประกวด
- ผู้|ฟัง|บอก|ว่า|ปีก|กาง|ใน|รูป|ที่|ถ่าย|ไว้|ออก|จน|เห็น|ขน|ทุก|เส้น

The pair is artificial, and target success does not imply every other boundary is correct. Ensemble gets 54/87 total vs 49/87 V3-gap; exact-unseen surface accuracy 46/76 vs 41/76. Those are useful early signals, not proof that the model understands Thai grammar or robustly infers unfamiliar lexical words. **15/16 right-only pairs still fail.** No diagnostic output was used for changes after freezing.

### Actual minimal payload and JS latency

| Model | Raw bytes | Gzip bytes | p50 ms / 500 chars | p95 ms |
|---|---:|---:|---:|---:|
| v2 | 557,384 | 246,383 | 14.29 | 31.19 |
| v3-gap | 894,938 | 457,448 | 41.45 | 66.05 |
| intl | built-in | built-in | 0.17 | 1.35 |
| char | 129,453 | 99,821 | 41.24 | 65.62 |
| syllable | 178,874 | 143,893 | 48.78 | 84.53 |
| ensemble | 281,572 | 233,564 | 96.62 | 182.88 |

JS is a genuinely portable, unoptimized reference kernel. Weight assets are tiny; code still dequantizes to Float32 in RAM. Actual package assembly/loader output was checked and interleaved latency measured on shared Linux CPU (40 inputs of 500 characters/model after warmup); do not infer M4/iPhone throughput. The extra recurrent matrix operations, especially the ensemble, make this implementation slower than V2. A dedicated native SIMD/ONNX/Core ML kernel would need separate verification and measurement.

### Official OpenThai benchmark

Post-freeze source audit: **zero normalized exact train/dev overlaps across all seven test sets** (NFC plus whitespace removal). No corpus examples, official labels or scores were used to fit models or select thresholds. All 40,073 official input IDs and lossless reconstructions verified using the original scorer.

For efficiency, the external run uses the exact JS-extracted features/windows and exported Int8 weights dequantized into a batched CPU PyTorch reference kernel. The decoder implements exactly the JS threshold and ensemble mixture. Before scoring, fixed evenly spaced 100 rows per dataset (700 total) were checked against the real standalone JS neural kernel; additionally every row with a reference boundary within ±0.001 of any threshold (360 rows) was recomputed by the JS kernel. **Zero disagreements** in these checks; no near-threshold row changed. This is not a claim of a formal floating-point equivalence proof for all positions; the fully portable JS-only benchmark runner is available as a reproduction alternative. Python/JS logit parity on the saved dev samples was within 0.000006 (1,632 positions total). The latency table above is measured from actual packaged JS calls, not the PyTorch evaluation throughput.

| Variant | Word F1 mean | Boundary F1 mean |
|---|---:|---:|
| V2 hybrid256 (prior) | 77.70% | 88.93% |
| V3 gap (prior) | 78.11% | 89.08% |
| Intl.Segmenter (prior) | 78.23% | 88.88% |
| char | 75.55% | 87.66% |
| syllable | 76.61% | 88.27% |
| ensemble | 77.18% | 88.66% |

| Test set | Char | Payank syllable | Ensemble |
|---|---:|---:|---:|
| tud | 79.18 | 79.66 | 80.27 |
| pud | 73.53 | 74.83 | 75.79 |
| ws160 | 73.56 | 75.62 | 76.42 |
| vistec | 73.35 | 74.85 | 75.44 |
| bestdd | 77.61 | 78.42 | 78.76 |
| orchidndd | 73.08 | 74.46 | 75.16 |
| khm | 78.57 | 78.42 | 78.39 |

**Decision: do not replace the existing V3 word-segmentation experiment on accuracy or speed.** The character-only neural model scores 75.55%. Adding Payank's learned syllable cues gives 76.61%, a +1.06 percentage-point improvement on the fixed same-data benchmark, with only 49,204 additional weight bytes. The dev-selected ensemble produces 77.18%, just 0.93 points behind V3, but below the 80% objective. The fundamental size result is encouraging: the syllable model ships at 178,874 bytes raw (roughly 5× smaller than V3 gap); the ensemble at 281,572 raw (about 3.2× smaller). In unoptimized JS the neural models are **not faster** than V3 and the ensemble is much slower. Neither the higher development score nor 1/16 artificially constructed long-right-context successes justifies claiming semantic understanding.

If size is the central constraint, the single syllable network is the interesting research direction: it compresses lexical/context inference into about 150 KB of weights, with no dependence on V2/V3 classifiers. This controlled ablation supports keeping Payank syllable cues. To close the remaining accuracy gap we should prioritize consistent independently annotated lexical-word labels and genuine context-alternation cases (and possibly train a somewhat longer / larger contextual network selected on independent dev); then optimize the chosen runtime natively. We should not use test examples as training records or tune on these seven datasets. V3 remains the best-scoring prior experiment; this is a separate branch.
