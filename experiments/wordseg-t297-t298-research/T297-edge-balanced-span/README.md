# T297 — Balanced edge/interior dynamic span loss

One fixed exploratory alternative to T289 on the same grouped own-source OOF folds, no official/retired/supplemental data. T289's exact sampled span files, order shuffle, weighted nested targets, b20/3-bit QAT, seeds 6101/7103 and ep4 all unchanged.

The auxiliary smoothmax is separated by hard gap label. For each span and group k, L_k = c·log(1 + mean exp((1−2k)(z+.3))), where c=.25 for each group if both labels are present, otherwise .5. This changes only gradient weighting within each span, with total loss coefficient .5. Frozen-pass feature-gradient aggregation unchanged. Numeric finite difference max error 6.6e−12, empty-span control byte-exact at all saved epochs. Existing T278/T289 score tallies exactly reproduced.

**Rejected:** 8,445 trusted rows / 7,513 clusters. T297 strict Word F1 89.698/89.725%, OOV-long recall 55.301/55.200%. Relative to T278: word −0.029/+0.072 pp, OOV-long −1.805/−0.992 pp. Relative to T289: word −0.070/−0.149 pp, OOV-long −3.585/−5.492 pp. Mean paired cluster 95% OOV CI vs T289 [−5.327,−3.761] pp. Both preregistered comparison gates fail. No full transfer.

The tradeoff moves toward splitting, not simply improved granularity: FP vs T289 4045→4803 and 3871→4816; FN 2343→1721 and 2448→1687. Length recall delta vs T289 (1–2,3–4,5–6,7–12,13+): seed6101 +.76,+1.56,+.75,−1.26,−3.84 pp; seed7103 +.91,+1.91,+.78,−1.52,−7.36 pp. Equalizing gradient mass over edge/interior overshot; retain existing frozen candidates, not this objective.

Six actual fold checkpoints are privately archived; packages 72,056–73,197 bytes, 1,048,576 exact dense weight decode checks per package. No external score claim; no runtime/deployment changes.
