# T138 — 2-bit QAT codebook shape ablation

Fixed train-only v13 matrix from T122, 324,916 jointly trusted positions, 10,698 rows, SHA c154a90d9afd7fe293b4bb008b320442f6a437ee16cf17fcb204d0cfad90e8e5. Same dropPairs 31-feature b18 static runtime as T131, same from-zero latent AdaGrad genuine QAT, rate .08, no sparsity penalty, seed6101, fixed scale .01432486979788792, eight epochs, 2,599,328 row updates/arm. Quantized integer sum is the forward every step; latent STE used only for gradient update. Exact zero at index 2, no change to data/model architecture or 2-bit packing. The four level arrays are the only varied factor. Projection evaluates squared distance to each level, retaining zero on ties; latent clipping uses actual min/max, so the two-positive arm is valid.

Predeclared codebooks [-127,-32,0,33] (T131 control), [-96,-32,0,32], [-64,-16,0,32], [-64,16,0,48]. Checkpoints ep1,2,4,8, threshold grid [-.6,-.3,0,.3,.6] same fit-only 785 texts old+T54..T109, fixed objective. No held/official access. Strict deployment cap 60,219 B, historic 67,725 B also reported. All five control checkpoints and configs (ep0/1/2/4/8) byte-for-byte exact T131; all four fit scores and actual trimmed packages identical.

| Model | codebook | fit | trimmed rANS bytes |
|---|---|---:|---:|
| T131 zeroBase ep2 / exact control | -127,-32,0,33 | 90.12260% | 60,219 |
| neg96 ep4 | -96,-32,0,32 | 90.45878% | 69,349 |
| neg64 ep2 | -64,-16,0,32 | 90.25834% | 72,055 |
| neg64 ep4 | -64,-16,0,32 | 90.80087% | 78,105 |
| posTwo ep4 | -64,16,0,48 | 90.46611% | 68,566 |

No new winner under either cap. The tighter negative codebook ep4 improves +0.67827 pp over the cap winner (+0.79569 pp over its same-epoch control), but increases entropy-compressed size by 17,886 B over current cap. The two-positive ep4 improves +0.34351 pp over cap winner and misses historic cap by 841 B. Narrow code levels appear to offer more fine-grained weight choice at expense of greater nonzero coefficient density; this is a fit-only tradeoff, not evidence of official generalization. Do not promote oversize candidates. A separate predeclared sparsity × codebook ablation could test whether this gain survives compression.

All 16 rANS checkpoint restoration SHA exact and five selected raw/trimmed fit prediction sets exactly match all 785 texts. Train feature/runtime parity in packed-parity-aggregate.json. Reproduce using authorized private training inputs: bash train.sh; python package.py; node evaluate.mjs; python pack.py; python trim.py; python finalize.py; node verify.mjs; node parity.mjs packed; python comparison.py. No dataset or private feature array should be published. No held/official test or push.
