# T192 LATTE-WordSeg-Lite reproduction

Official model: https://huggingface.co/iapp/OpenThai2.0-LATTE-WordSeg-Lite, version 0.1.2, pinned release verified locally. CC BY-SA 4.0 model and dictionary; Apache-2.0 code. No model weights or corpus redistributed. Actual inference on the same 40,073 OpenThai lines and shared Word/Boundary F1 scorer as T191.

| Mode | Word F1 | Boundary F1 |
|---|---:|---:|
| Short (default) | 85.6592% | 93.3070% |
| Long | 83.0815% | 91.9584% |
| Minimal | 82.0900% | 91.5043% |
| Published fixed corpus-unit mapping | 88.9701% | 94.8148% |

All four match reference values within 0.011 pp; INT8 batch quantization can change some outputs. Corpus-unit mapping is not a single fixed mode. Training-exposure caveats and differing definitions of a word apply; see paper https://arxiv.org/html/2611.21300v1.

Storage: ONNX 2,978,130 B, dictionary 844,547 B, class and manifest 4,695 B; total model assets 3,827,372 B. Compressed wheel including code is 3,471,506 B, runtime dependencies separate. Warm one-thread exact same 100 inputs / 7,146 characters: median CPU 316.685 ms serial, 189.866 ms batch. On same CPU and inputs, actual compact Payank T131 29.711 ms, T171 30.474 ms, Khammoon ONNX 365.026 ms serial. This is a run-specific measurement, not vendor hardware. No model retraining, threshold tuning, or benchmark-assisted selection.

Readable aggregate evidence and scripts only; internal raw reference identifiers/hashes, per-row predictions and external model weights are not shared. The complete verification manifest remains local.
