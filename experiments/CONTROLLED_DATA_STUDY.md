# Controlled data-factor experiments
All compact arms use b18, same 2-bit parameter budget, same optimizer and fit freeze within study; distinct experiment baselines are not pooled as a causal ranking. T115 evaluates all predeclared selected arms on the identical **737 held rows / 11 frozen cohorts**, with a paired 500-family-cluster bootstrap. Objective is 50% old cohort + 50% mean fresh cohorts, each average of micro/macro Word F1. Not OpenThai or human gold; no held/benchmark training or threshold selection.

| Factor | Compact fit effect (pp) | Independent held effect (pp, bootstrap 95%) |
|---|---:|---:|
| Label quality, same 981 passages and 30,230 matched positions, 1,410 changed labels, clean vs old weak control | +0.224 | **+1.549 [+0.744,+2.309]** |
| General non-Wiki T88 +8k positions, two reps vs same v7 base | +0.151 mean | +0.285 [−0.469,+1.079] |
| Targeted original T92 +8k positions | +0.354 mean | +0.675 [−0.125,+1.461] |
| Structural diversity T98 +8k positions | +0.195 mean | **+0.980 [+0.234,+1.717]** |
| Long lexical T99 +8k positions | +0.182 mean | +0.402 [−0.306,+1.143] |
| Same Wiki source/95 passages/5,042 positions, rarity vs disagreement | −0.286 | +0.193 [−0.345,+0.802] |
| Full unique T98 vs quarter repeated to equal update count | +0.194 | +0.059 [−0.770,+0.823] |
| Hard S vs .85 soft S/L, same trusted positions | +0.100 | +0.334 [−0.391,+1.056] |
| Hard L vs .85 | −1.754 | **−1.356 [−2.246,−0.577]** |

Label-quality comparison strongest because content/features/masks/order identical. Cohort-package effects remain source/length/label-frequency confounded. Same-source structural novelty 7.34× does not establish higher score. Quantity not monotonic; repeated exposures almost match unique full data on held at equal updates. Hard S fit-selected compact candidate chosen before held, evaluated once on OpenThai: 78.8359%, boundary 89.8317. Lossless rANS and conservative formatting Trim T117: 69,034 bytes, all 40,073 raw predictions identical to untrimmed parent (labels not used in parity). The result is a new small-package champion, not official comparative evidence for every ablation arm. Prior 73,403 B78.6738 retained. No raw annotations, predictions, benchmark/held text, or old weak control model weights published; source and aggregate only for controls; selected own compact packages retained for reproduction.
