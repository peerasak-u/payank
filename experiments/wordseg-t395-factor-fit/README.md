# T395 — approved T390 partial-factor design after T394 readiness (FAIL)

Original T390/T392 readiness failure remains unchanged. T394 separately passed data-only extension; approved new fit on exact combined private factor-mask output. 259 complete factor pairs, T38990 train-only, T39295+T39474 fresh grouped held (169 pairs/338 rows,168 coarsest groups). All group/fold support settled before fit. S heads trained 155/186/177 balanced pairs, A head known A0 56/84/86 and A1 203/232/227, unknown masked, matched 2048 stage-only exact attached-marker old route control pairs74/82/80. Same fixed BCE+L2 and family weight, int8, thresholds ±ln9. Two 1024 factor heads and original exact proposal lattice; native already-separated left unchanged, only repair selected exact native whole proposal if all attachment decisions confident and supported. No positive promotion. No newly invented arcs/cuts. Prior T389 never evaluated; no v13 labels fit in this approved prospective step. No previous independent/official/retired data.

Fresh exact-scope Word calculation includes all whole-positive and only all-attachment-known negatives (286/338 rows, 610 exact gold tokens), partial masks used only for separately known A0/A1/inter correctness. Of 135 native false whole cases, 92 fully exact known and structurally reachable; all113 fresh known A0 units support exact stem+literal dot pretokens or allowed exact proposal (0 unreachable). No denominator hidden.

| Fresh scoped metric | Native | Exact-only matched old route | Factor route |
|---|---:|---:|---:|
|Word F1 %|29.617|52.085|41.791|
|True whole /169|130|156|130|
|False whole /169|135|98|100|
|Exact reachable FP repaired /92|0|29|24|
|A0 correct /113|20|17|32|
|A1 correct /215|0|91|58|
|Known inter cuts correct /608|294|401|359|

Factor +12.174pp scoped Word paired coarsest-group CI[+7.677,+17.032], versus exact-only control −10.294pp CI[−17.718,−2.799]. Factor exact reachable FP repair24/92=26.09% vs required70%, all FP reduction35/135=25.93%; no new false whole (by construction), no lost native true whole, known A0/A1 and inter correctness all improved vs native. T392 exact repair7/42=16.67%; T39417/50=34%. Route 35 repaired,212 sep confidence abstentions,18 attachment confidence/arc abstentions,73 native already separated. Control degraded A0 20→17; factor preserved native correct and improved A0 20→32, but much lower A1 recovery than control. No substitute and no threshold adjustment.

Gate FAIL despite meaningful safe correction signal. All 338 held training-family rows native trace/roundtrip/EGC/whitespace/pretoken and outside-scope parity for factor and control. Stop before original broad scoring, full package/speed, independent or official evaluation. Nine private fitted gate assets archived byte exact for research reproducibility only. No public weights.

Reproduce node prepare.mjs; OPENBLAS_NUM_THREADS=1 python train.py; node synthetic-score.mjs; python aggregate.py. Aggregate/report and code safe; private targets, masks, groups, fit rows, weights/archives not publish.
