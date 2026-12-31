# Payank T23 Multi-Expert — exact V2 (experimental)
Frozen 2026-12-31. This experimental standalone Node.js word-segmentation runtime preserves Payank's syllable-grammar front end and adds an INT8 sparse shared backbone with four residual experts and a soft boundary-level gate. No browser or Jaana integration is claimed.

| Metric | Result |
|---|---:|
| OpenThai Word F1 (40,073 texts, seven sets) | 80.678871949% |
| Boundary F1 | 90.652182016% |
| Standalone runtime bytes (16 files) | 1,227,328 |
| Warmed 100-sentence serial median, single cloud CPU | 30.919 ms |
| LATTE-Lite serial / batch, same sample and CPU | 193.138 / 162.394 ms |

The exact V2 optimization shares syllable features and reuses temporary arrays; all seven sets have identical prediction hashes to the frozen pre-optimization model. No official benchmark data was used in training or parameter selection. Independent fit data was used for model/threshold selection before the official evaluation. Training review was AI-assisted, not human gold. The 85% stretch target remains unmet. Soft routing is not proven to learn semantic categories; equal-weight ablation matched independent aggregate results but was not exact on all official output hashes. Over-segmentation of compounds and unseen proper names remains a limitation.

The speed test used 100 sentences (7,146 characters), three fresh processes with seven warmed repeats per process, single pinned CPU, excluding model initialization; median of round medians. Multi-runtime interleaved stress median was 94.456 ms. Results do not represent Mac performance.

## Use
```js
import { tokenize } from './package/node-loader.mjs';
console.log(tokenize('วันนี้อากาศดี'));
```

Run `node verify.mjs` to check package bytes, SHA-256 integrity, and round-trip invariants using newly authored examples. This does not rerun the official benchmark. No raw training or held-out data, benchmark rows, private checkpoints, or user-specific inputs are included.
