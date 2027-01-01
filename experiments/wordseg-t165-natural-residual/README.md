# T165 — matched natural expansion on frozen T131 mixed-precision residual

Fixed 512 bucket IDs from v13-only gradient utility (verified exactly equal to T161 IDs); base bit codes, bias, threshold −0.3 and scale frozen. Both arms add 32,678 positions to the same 324,916 historical training positions. Repeat samples v13 positions and natural uses T157 independently trusted positions. The two matrices contain the exact original v13 prefix and identical additional S/L strata (00=24,504, 10=628, 11=7,546). Matrix and frozen-weight hashes checked before training. T161's existing residual optimization unchanged: four quantized-forward AdaGrad epochs, clipping, L2 and 512 buckets. Seeds 6161/7163, matched 1,430,376 updates each. All evaluations restricted to 785 historical pre-T143 fit rows.

| Seed | Repeat | Natural | Natural minus repeat |
|---|---:|---:|---:|
| 6161 | 90.1664% | 90.1827% | +0.0163 pp |
| 7163 | 90.1304% | 90.1829% | +0.0525 pp |
| Mean | 90.1484% | 90.1828% | +0.0344 pp |

Frozen base historical objective 89.7584%; all residual arms improve this diagnostic, but new natural data has only a tiny consistent incremental gain relative to repeat. No strong evidence of meaningful natural-data advantage under this narrow fixed residual capacity. The apparent aggregate win is driven by old fit (+0.1295 pp in both seeds); the 11 fresh historical cohorts actually decline by −0.0968/−0.0245 pp versus repeat. No promotion or generalization claim.

Each payload is 59,146 B (1,073 under 60,219 cap), with 262,144 B logical resident dense weight table versus base packed 65,541 B; transient init buffers excluded. Exact score parity 29,027 entries across 1,274 Thai runs and 785 rows per arm against independent packed-plus-map reference; zero residual exactly matches frozen base. Warm serial paired rotating timing on 100 old-fit rows, CPU medians base 41.599 ms, repeat 37.165/39.900, natural 37.499/36.882 ms. Shared CPU contention/noise; not direct comparison with earlier T161 benchmark.

No reserve, held, official or post-fit tuning. Private training matrices omitted. See preregister.json, train.cpp, evaluate.mjs, reference-runtime.mjs, aggregate.json, package binaries and train aggregates.
