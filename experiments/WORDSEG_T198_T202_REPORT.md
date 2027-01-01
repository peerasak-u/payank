# T198, T201, T202: negative compact architecture research

- T198: 12-channel depthwise/pointwise dilated contextual INT8 CNN (1,741 B core head) on unchanged T131 short base. Gated/ungated two seeds, 3 fixed epochs. Total ~45.8 KB; historical fit objective −0.22 to −0.50 pp versus frozen base. CPU ~1.72–1.83× baseline for same historical 100 texts. Exact reconstruction, zero-residual parity, and grapheme safety on all 12,391 own train texts. No held or official, no promotion. Independent or joint-context training might behave differently.
- T201: signed feature hashing based on fixed unused high-bit parity in b18, matched two-seed QAT. Historical fit −0.4535/−0.5549 pp, package slightly larger and slower. No held or official, no promotion.
- T202: frequency-selected sparse full-ID overrides of wide T197 weights. 8,192 overrides ~57.5 KB; mean historical fit −0.8545 pp compared with b18 control, despite improved approximation error. 16,384 exceeds preferred cap and still loses b18. Wider exact table remains better on historical fit. Exact runtime and quantized hash-score parity all arms. No held or official, no promotion.

Source and readable aggregate metrics only. No raw training or evaluation records, internal reference hashes, labels, predictions, or weights distributed in this archive. All research packages retained locally.
