# T141 — codebook shape × train-only adaptive rate QAT

Fixed v13 jointly trusted hard-S matrix from T122, SHA c154a90d9afd7fe293b4bb008b320442f6a437ee16cf17fcb204d0cfad90e8e5; 324,916 positions. Fixed T131/T136/T138 dropPairs 31-feature b18 runtime, exact 2-bit code index (zero at index 2), scale 0.01432486979788792, same zero-init latent STE AdaGrad/rate .08/seed6101, 8 epochs = 2,599,328 row updates per arm. Only codebook shape and predeclared T136 rate cap vary across four arms. Clipping uses actual min/max for both two-negative and two-positive levels. Quantized integer sum remains the forward each training update.

Unchanged T136 controller: relative code costs from smoothed current counts, max(.25, log2((nZero+1)/(nCode+1))), zero cost 0; every 16,384 rows and epoch-end, find lambda via doubling and 16 bisections to satisfy estimated rANS bytes ≤ cap−24; apply full-table projection; no fit feedback. Both shapes [-64,-16,0,32] and [-64,16,0,48], both 60,219 and 67,725 byte caps; all arms fixed 8 epochs, candidates 1/2/4/8. Actual trimmed rANS package size, not estimate, determines eligibility. Fixed threshold grid [-.6,-.3,0,.3,.6], original 785-text old+T54..T109 fit objective; no held/official.

| Model | fit | actual trimmed package |
|---|---:|---:|
| T136 strict champion (base levels rate60 ep4) | 90.32465% | 60,194 B |
| T141 neg64rate60 ep8 | 90.13557% | 60,194 B |
| T141 posTworate60 ep8 (strict cap winner) | 90.25063% | 60,193 B |
| T141 neg64rate67 ep8 | 90.44775% | 67,698 B |
| T141 posTworate67 ep8 (historic cap winner) | 90.56331% | 67,699 B |
| T138 unrestricted neg64 ep4 | 90.80087% | 78,105 B |

Strict-cap T141 remains −0.07403 pp below T136 champion, despite same-size matched ep8 improvement +0.18035 pp. Strict cap remains 60,219 B; do not promote oversize. Under historic 67,725 B cap posTworate67 ep8 improves +0.35720 pp over matched T136 rate67 ep8 (−1 B), +0.23865 pp over T136 best 8-epoch candidate, +0.08665 pp over T136 12-epoch extension 90.47665% at 67,701 B. Against T138 same shape/epoch without rate control: +0.36712 pp and −8,039 B. Thus controller and two-positive codebook can work together at old cap, but strict target has no improvement. In tight negative codebook rate60 ep8, middle negative code gets zero usage (effective ternary, though unchanged 2-bit format), evidence of capacity/entropy bottleneck.

Frozen fit-only selection, no generalization claim. All 16 checkpoints rANS weight restoration SHA verified, 4 selected model predictions exact before/after trim on all 785 fit texts. Full v13 feature/runtime parity in packed-parity-aggregate.json. Reproduce with authorized private inputs: bash train.sh; python package.py; node evaluate.mjs; python pack.py; python trim.py; python finalize.py; node verify.mjs; python comparison.py; node parity.mjs packed. No private data publication, held/official evaluation, or push.
