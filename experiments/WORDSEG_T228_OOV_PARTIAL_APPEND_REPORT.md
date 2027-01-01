# T228: matched own-source partial-supervision append

T227's 1,703 unanimously labeled positions from 71 new own-source rows were appended to the exact T225 combined base. Control appended 1,703 distinct own-training positions from 71 rows, exactly matched per-row S/L counts and appended hard target ordering. Same 376,841 positions × four epochs, two fixed seeds, b20.

| Seed | T225 historical Word F1 | Repeat control | New partial |
|---|---:|---:|---:|
| 6101 | 92.02317 | 91.14968 | 91.46077 |
| 7103 | 92.04283 | 91.38895 | 91.32208 |

New vs repeat +0.31110/−0.06687 pp; mean +0.12211, inconsistent. OOV recall T225 61.333/60.267%→repeat 53.333/55.733→new 53.867/56.000. False cuts/missed T225 260/150 and 247/165; repeat 353/101 and 336/100; new 355/96 and 324/104. Both append arms shift toward over-splitting relative to T225 fixed-threshold baseline; effect cannot be attributed to new data quality alone. New stored sizes 88,875/88,745, repeat 89,035/88,916 bytes. Exact decoding, packed/plain and 18,714 direct score parity passed across four arms. No fresh/official evaluation, no promotion.

Aggregate only; no raw text, labels, private identifiers/hashes, predictions, or weights. The frozen T226 evaluation candidate was untouched.