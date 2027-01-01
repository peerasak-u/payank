# T277 — length-associated, class-mass-preserving gradient weighting

Predeclared train-only OOF test on the recovered v13 exact 324,916-position matrix and three grouped folds. Mark trusted no-cut positions inside a wholly Thai gold SHORT span of at least 7 UTF16 units, and true cuts adjacent to such a span. Raw gradient weight 1.5 for marked, 1 otherwise, normalized separately within each hard S class of each training complement to preserve its total class weight. All architecture, feature width, label sequence, order, epochs (4), penalty .06, threshold -.3, scale and two seeds fixed. Exact unity-weight control verified at ep0/1/2/4. No official or retired held data.

| Seed | Long (7+) recall base / weighted | Strict Word F1 base / weighted |
|---|---|---|
| 6101 | 80.983 / 81.352% | 89.748 / 89.684% |
| 7103 | 79.706 / 80.345% | 89.662 / 89.686% |

Mean long recall gain +0.504 pp; paired 7,513-group bootstrap 95% CI [+0.293,+0.713] pp. Both seeds positive; strict overall F1 regressions within the .1 pp gate; predeclared gate passed. Gains concentrate in length 7–12 (+.386, +.694 pp), not length 13+ (+.107, -.213 pp). Length 5–6 recall falls (-.830, -.619 pp). Trusted FP/FN 4107/2941→4154/2949 and 4759/2445→4715/2437. No new inference cost or parameters. Actual weights saved privately. Training-source OOF only, not external benchmark.

## Descriptive lexical-novelty audit
Measure lexical novelty relative to each held group's training complement, not a runtime dictionary. Among 15,192 wholly Thai long gold occurrences in strict rows, 4,209 are token-OOV and 3,933 are stricter NFC raw-substring-OOV. The T274 b20 vs b18 raw-OOV long recall is 59.802 vs 57.818 (seed6101), 56.623 vs 56.293 (7103), +1.984/+0.330 pp. In T277 weighted vs b20 base, raw-OOV long recall 59.497 vs 59.802 (-.305 pp) and 57.107 vs 56.623 (+.484 pp). Seen long recall improves +.674/+ .701 pp. Thus the overall gain does not yet show robust unfamiliar-word generalization; report this explicitly. Selection gate did not use these later descriptive metrics.

Next test fixed nested distillation with outer group isolation; only then consider a full weighted student. No live promotion or official score.
