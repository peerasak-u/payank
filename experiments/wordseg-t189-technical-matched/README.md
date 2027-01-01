# T189 matched technical-domain data

Train-only paired study: 97 triple-reviewed technical natural-text excerpts; 5,425 jointly trusted legal positions. Identical training core plus matched repeated data vs new independently reviewed technical data. Both use the same two fixed seeds and compact three-bit QAT. Historical fit only, no held or official used for training/tuning.

| Seed | Repeat Word objective | Novel Word objective | Novel minus repeat | Novel size |
|---:|---:|---:|---:|---:|
| 6101 | 91.6270% | 91.7213% | +0.0943 pp | 52,376 B |
| 7103 | 91.3735% | 91.1598% | −0.2137 pp | 52,179 B |

Mean −0.0597 pp; no consistent novelty advantage in historical fit. All eight compared packages within size cap, exact runtime parity on all 785 fixed historical diagnostics. Subsequent independently adjudicated T190 technical transfer diagnostic (51 rows, 37 families): mean novel-vs-repeat +0.7324 pp, cluster paired CI [−0.0026,+1.4593], both seeds positive; evidence bar failed, reserve retired. No official rerun or promotion.

Source and readable numeric aggregate evidence only in this archive; no private input identifiers/hashes, training records, labels, or predictions. Experimental T189 artifacts remain in the research workspace and were not published as packages.
