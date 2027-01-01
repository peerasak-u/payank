# T234–T237: provenance, nested labels, exact three-bit table and transfer

## T234 provenance research
A genuinely fresh four-domain source was not confirmed. PRD agricultural public news has a catalog license explicitly marked Creative Commons Attribution: https://data.go.th/en/dataset/kaset (source-specific licensing must be verified). The larger PRD mirror is not treated as universally licensed merely from a mirror card. Prior source families include ThaiTrees, ThaiNER/ThaiGov, pseudo-LOTUSDIS, and Wongnai search queries; avoid reuse and do not treat a related corpus as demonstrably disjoint. Parliamentary raw transcript license not established. No social/spoken/wiki replacement source approved. Direct PRD catalog request returned HTTP 500; no corpus downloaded, no retries or access-limit evasion. A formal-news-only diagnostic, if subsequently sourced legitimately, cannot serve as a general promotion gate.

## T235: nested ordinal auxiliary supervision
Training-only trusted own 354,220 EGC locations, original SHORT target mix plus normalized .1 hard LONG auxiliary on shared SHORT logits minus fixed prevalence-logit margin .077130. No separate stored runtime head. Same data/steps/seed; matched all-zero auxiliary controls reproduce T197 weights exactly.
| Seed | Control historical F1 | Ordinal F1 | OOV recall delta pp | Ordinal bytes |
|---|---:|---:|---:|---:|
| 6101 | 91.97275 | 92.01236 | +0.5333 | 89,048 |
| 7103 | 91.61437 | 91.78767 | +1.3333 | 88,989 |
Both historical fit signals positive, no fresh held/official. Exact runtime parity.

## T236: exact three-bit in-memory table
The existing eight-symbol rANS asset is unchanged. Directly decode index bits: 393,216 bytes + 8-byte codebook vs nibble 524,288+8 and dense 1,048,576. Stored runtime package 88,710 bytes vs nibble88,650/dense88,607. All weight values, 785 historical token rows, 29,027 logits including 18,714 finite exact. Fresh GC'd Node runtime ArrayBuffer growth exact dense1,048,576/nibble524,288/threebit393,216; no dense table retention.

Same 100 texts, 4 warmups/9 interleaved: core1 CPU median dense/nibble/threebit 12.459/12.419/12.652ms, p95 .333564/.280346/.344989ms; core2 CPU11.343/12.444/13.505ms, p95 .284683/.318759/.367543. Relative to nibble, threebit CPU +1.88/+8.53%, p95 +23.1/+15.3%. Prefer nibble balancing speed and table memory; threebit optional severe memory constraint. Not total process RSS. Source-only synthetic helper and 5,022-check test in accompanying directory.

## T237: same ordinal objective transferred to T232 b21 dual-bank SWA
Same T235 .1 auxiliary and margin, same T232 mapping/steps/SWA. Normal endpoints oversized; eligible averaged endpoints:
| Seed | T232 SWA historical F1 | Ordinal SWA | OOV delta pp | Ordinal bytes |
|---|---:|---:|---:|---:|
| 6101 | 92.02589 | 91.62652 | −1.60 | 97,525 |
| 7103 | 92.04013 | 92.00723 | −1.0667 | 97,381 |
Matched normal/SWA controls byte-identical, exact parity all eight endpoints. The ordinal addition is not beneficial on this backbone. Do not replace frozen T232 or claim generalized gain.

No newly scored held/official benchmark, raw corpus, annotations, predictions, private IDs/hashes, or learned weights in public report. T226 retired permanently; T212 remains verified compact challenger. Production unchanged.