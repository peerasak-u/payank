# T142: training-order seed variance

Fixed T131 v13 hard-S genuine QAT recipe, exactly 2 epochs and 649,832 supervised updates, dropPairs 31 feature columns, b18 codebook and identical zero init/optimizer/scale/penalty. The only changed variable is std::mt19937 shuffle seed; seed 6101 exactly reproduces T131 weight SHA, fit and package bytes. Four seeds predeclared; all frozen and retained, no seed selection. Fit thresholds individually calibrated using identical grid, and fixed -0.6 T131 threshold sensitivity separately reported. Fit old + T54..T109 only; no held/official scores or training use.

| seed | fit % | actual trimmed bytes |
|--:|--:|--:|
| 6101 | 90.12260 | 60219 |
| 2718 | 89.97397 | 60132 |
| 31415 | 89.43939 | 60110 |
| 20270101 | 89.73832 | 60194 |

Mean 89.81857%, sample SD .29822 percentage points (population SD .25826), range .68321 points. Fixed original threshold gives mean 89.70762%, SD .36683 and range .89397. Old-fit SD .63053 vs fresh aggregate SD .10835. Mean package 60,163.75 B; sample SD 51.20 B, range 109 B. All ≤60,219 B.

This is evidence training ordering alone materially changes the fit objective at almost unchanged size. Many earlier single-seed 0.1–0.5pp gains are within this variation. The sample SD is descriptive across four seeds, not a statistical significance threshold for paired interventions. The stronger next design is same-seed paired experiments for each new technique; report all per-seed deltas, uncertainty and fit/held separately. No claim about official benchmark variance until separate authorized frozen evaluation.

Reproduce: bash train.sh; python package.py; node evaluate.mjs; python pack.py; python trim.py; python finalize.py; node verify.mjs; node parity.mjs student; node parity.mjs packed. Source and aggregate only; do not publish private labels or matrices.
