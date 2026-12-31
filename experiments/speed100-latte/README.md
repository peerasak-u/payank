# V36 vs. OpenThai LATTE Lite: controlled 100-sentence latency test
Original independent Thai sentences; 100 unique lines, 7,146 Unicode code points, 57–88 characters each. No official benchmark inputs/labels, no training or tuning. Data SHA-256 d4e40d086ce6c5512cd643cb458ef488990ba44b314cd3c15d1ef46fc2eefb60.
CPU Intel Xeon Platinum 8573C; pin both to same logical CPU (taskset -c 0); OpenThai threads=1, warm-up 10, then 3 repeats, median; exclude initialization time. V36 exact archive at commit fed86b616409f33f6356751662f508dfa4f714bc, SHA-256 4a9623a88ba78422e092fde047ea4ab9a784d813a7e2808b5aa666e4a32b86da, standalone JS Node v24.24.0. LATTE official 0.1.2 wheel from Hugging Face, short unit, ONNX Runtime 1.32.0.
- V36 serial: 7.475828 s, 956 chars/s.
- LATTE serial: 0.227413 s, 31,423 chars/s; 32.9× faster.
- LATTE native batch: 0.166870 s, 42,824 chars/s; V36 has no native batch. 44.8× compared to V36 serial loop.
- Lossless outputs for both. No LATTE serial/batch token differences on these 100 inputs.
- These are wall-clock comparisons of the deployed implementations, not architecture alone and not Mac/iPhone results.
Reproduce: unpack V36 archive in v36/, install official wheel + dependencies in Python environment, run corpus.py, then taskset -c 0 node bench-payank.mjs and OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 taskset -c 0 python bench-latte.py.
