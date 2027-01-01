# T267: fixed training-only syllable identity group dropout

Current T250 b20 base, same original training data/order/labels/targets/steps and fixed p06/four epochs/threshold. Prior T137 old model per-slot character dropout was distinct and weak. Prespecified 10% independent position-update group masking exact syllable identity/pair slots 1–5 and14–15, retain mixed lexical crosses, all local character/ngram21–30 and structural/position features. This is NOT pure orthographic-only training. Same group mask in quantized forward/STE, no inverted scaling, no inference change. Independent RNG seed2670000+seed, threshold429496729, no sweep. Matched no-mask controls exact T250 bytes/config.

| Seed | T250 historical F1 | Group dropout | OOV recall before→after | Dropout bytes |
|---|---:|---:|---:|---:|
| 6101 | 92.08847 | 91.97866 | 61.3333→62.4 | 89,256 |
| 7103 | 91.86775 | 91.64896 | 60.8→60.5333 | 89,479 |

Mean historical F1 −.16430 pp, OOV inconsistent. FP/FN 258/151→238/173 and243/171→233/190: fewer false cuts, more missed cuts. Observed mask frequencies 149,293 and150,245 of1,500,552, same steps/shuffle. Both packages under100KB but larger; exact decode/packed/plain/token parity785 rows and direct18,714 scores all arms. Hash collisions and unscaled masking could shift calibration; no generalized claim. Reject fixed arm, no further sweep or T250 freeze modification. No fresh held, official benchmark or T226 use. Aggregate only, no raw texts/labels/private IDs/weights.