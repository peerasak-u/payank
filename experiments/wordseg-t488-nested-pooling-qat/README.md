# T488 — actual matched nested pooling FIT mechanism rejected
Exact T449 historical FIT only, 55,243 legal trusted gaps / 1,821 rows / 1,610 roots. Both seeds b20 fixed 16 epochs, D native sum, R matched mixed directional group pooling, S semantically directional pooling; both seed D ep4/16 byte-identical original checkpoints. No held/official data. Six actual packages, rANS exact dense roundtrip; independent feature-matrix score/native parity at 336,186 legal gaps, 10,926 packed/direct token checks. Same fixed raw100 warm CPU sample, 5 warmups / 15 rotating measurements.
| Seed, arm | Strict FIT Word F1% | extra/miss | weighted BCE | stored bytes | CPU100 median ms |
|---|---:|---:|---:|---:|---:|
| 6101 D |98.2293|194/30|.006165|96,450|18.7022|
| 6101 R |98.0587|199/40|.009108|102,880|18.8188|
| 6101 S |98.0355|197/44|.009276|103,970|20.4645|
| 7103 D |98.2333|196/29|.006098|96,341|17.9974|
| 7103 R |98.0483|206/34|.009079|102,701|18.6619|
| 7103 S |98.0254|206/36|.009185|103,840|18.0340|
Directional pooling reduces FIT Word F1 by .194/.208pp vs sum and .023/.023pp vs random, extra/miss regress and packages exceed 100k by 3,970/3,840 B; speed and BCE guard alone pass. Hypothesis that redundant summed magnitude can be removed with native max/min failed under fixed quantized solver. NOT independent performance, proof no nonadditive architecture succeeds, or official result. Stop, no retune, no candidate promotion. Public safe code and aggregate; private weights/checkpoints.
