# T242/T244: two-bank quantization audit and fixed re-projection

T232 b21 structural/context banks share a three-bit codebook. Training-only statistics show occurrence-weighted quantized RMS roughly 20.15/20.79 structural vs 28.91/29.23 context, endpoint occurrence .47% vs 3.36/3.44%, active nonzero 8.89/8.87% vs 7.05/7.05%. Endpoint occupancy is not direct clipping evidence. No latent master was originally saved.

T244 replays the exact two T232 own-training seeds and captures SWA master weights read-only. All 20 original checkpoint/config files and unity projections verified byte-identical. Predeclared pooled training-only occurrence-weighted penalized projection MSE with scale multipliers .8–1.25 in steps of 1/64, same symbol shape, ties closest unity. One common scale per bank across both seeds. No fitting on held or historical development scores.

Both bank searches selected the same minimum allowed grid multiplier 52/64=.8125 (scale .0116389571). Penalized MSE structural .041849→.037723, context .049147→.044284 (~9.9% lower); plain MSE ~29–31% lower. This is NOT evidence for different bank scales.

| Seed | T232 SWA historical F1 | Reprojected historical F1 | Reprojected bytes |
|---|---:|---:|---:|
| 6101 | 92.0259 | 91.6398 | 102,917 |
| 7103 | 92.0401 | 91.9062 | 102,848 |

Both exceed the 100KB cap and decline in historical Word F1. OOV recall +1.333 pp and unchanged respectively. Exact packed/raw weight decode, token parity 785 development rows and independent direct score parity 18,714 per seed. Timing on shared cloud not evidence for unequal-bank runtime performance. Reject, preserve frozen T232. No fresh held, official benchmark, or T226 access. Aggregate only, no raw data/labels/weights/private identifiers.