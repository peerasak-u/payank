# T146 — preregistered alternate validation

No reserve data, gold labels, predictions, or raw text are published or used in training.
15 frozen model packages were compared; seven fit the 60,219-byte cap. The natural reserve had 421 unanimous strict rows (211 dev / 210 sentinel) and 283 stable-partial rows. Fresh reserve had 145 strict (71 / 74) and 148 stable-partial rows. Remaining rows were quarantined. Three independent AI annotations are not human gold. Strict acceptance selects easier/more agreed cases, so these numbers are not comparable with OpenThai.

The fixed dev objective selected T139-rate60 (60,192 bytes) over T131 by +0.788 percentage points, and only this challenger was opened on sentinel. It gained +0.635 pp (paired family bootstrap 95% interval -0.397 to +1.527 pp). Natural sentinel objective 93.416% -> 94.630%; fresh 91.384% -> 91.439%. Stable-boundary F1 natural 97.050% -> 97.359%; fresh 97.080% -> 96.971%. No clear improvement given the confidence interval; earlier OpenThai results favored T131 (79.5136% vs 78.5796%). Retain T131. No reranking or model tuning on sentinel, which is retired for model selection. The full reserve remains evaluation-only forever.
