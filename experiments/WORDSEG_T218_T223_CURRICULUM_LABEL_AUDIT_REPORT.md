# WordSeg T218–T223: domain calibration and reviewed labels

Training-only, out-of-fold and historical development diagnostics, not fresh benchmark measurements. No official evaluation data used for training, selection or these diagnostics.

## T218: same-text source convention check
50 preselected short excerpts from 50 distinct VISTEC TRAIN documents. One blind reviewer annotated SHORT before reading source LONG; compare 2,518 shared legal interior EGC positions after excluding 8 uncertain positions.
- Source LONG boundary rate 33.3995%; blind SHORT 33.9158%, difference −0.5163 pp.
- Boundary F1 95.5752%, precision 96.3139%, recall 94.8478%; source 31 extra and 44 missing cuts.
- Extra: 20 compounds/expressions, 9 names/titles, 2 hashtags. Missing: 15 nominalization, 21 phrase/compound granularity, 2 typo/context ambiguities, 6 in one suspicious long source-token span.
- This weakens the prior hypothesis of wholesale labeling-convention shift. Different text domain/boundary density and optimization order are plausible. Source is VISTEC TRAIN CC BY-SA 3.0; no raw data or derivatives published here.

## T219: curriculum order
Exact prior T214 teacher, fixed folds/seeds and equal own+aux labels/step counts. Sole changed factor: L-only auxiliary updates first, own S/L joint updates last each epoch.
| Order | Own auxiliary control OOF S F1 | VISTEC auxiliary OOF S F1 | Relative human transfer |
|---|---:|---:|---:|
| Own first, auxiliary last (T214) | 89.161 | 85.026 | −4.135 |
| Auxiliary first, own last (T219) | 90.034 | 89.298 | −0.736 |
Human arm +4.272 pp, own control +0.873 pp; difference-in-differences +3.399 pp, all three relative human deficits smaller (−0.662, −1.011, −0.534). Exact 354,220 training OOF positions. No positive transfer yet. Ordering clearly matters.

## T217 independent second review and T221 expansion
Two blinded judgments; original training labels and teacher results withheld until both frozen. T217 120 training-only focal rows, T221 114 distinct new rows, balanced among three predeclared OOF strata. T221 sample capped prospectively at 38/stratum due strict feasibility. Enriched samples, not dataset population prevalence.
| Audit | S agreement | L agreement | Exact S/L pair agreement | Both high exact | Strict original mismatches |
|---|---:|---:|---:|---:|---:|
| T217 | 105/120 | 118/120 | 103/120 | 92 | 20 |
| T221 | 111/114 | 109/114 | 106/114 | 87 | 30 |
T217: all 20 strict mismatches compound SHORT-only 00→10. T221: 25 compound 00→10, 2 compound 11→10, 2 10→11, 1 syntax 00→11. No SHORT cut-to-join. Combined 50 strict candidates across unique training rows/families; conservatively recommend only 45 agreed compound SHORT boundary additions, defer five other edits.

## T222: matched label-only repair
Exactly 45 corrected SHORT positions; preserve LONG, features, rows/order/count and original OOF teacher probabilities. Same .8 hard/.2 soft mixture, unchanged training schedule, b20 four epochs and two seeds. Old target reconstruction matched original bytes; corrected hard component raises target .8 only at 45 positions.
| Seed | Control historical Word F1 | Repair | Control OOV recall (%) | Repair | Control bytes | Repair bytes |
|---|---:|---:|---:|---:|---:|---:|
| 6101 | 91.97275 | 91.90056 | 60.2667 | 61.3333 | 88,607 | 88,489 |
| 7103 | 91.61437 | 91.64839 | 58.4 | 59.2 | 88,507 | 88,450 |
Mean F1 −0.0191 pp, mean OOV recall +0.9333 pp. False cuts 267/254→266/249 and missed 148/171→153/171. Corrected training focal cuts +14 in each seed, no reversals; local learning only. Packed/plain parity passed 785 historical development rows each. No fresh evaluation or promotion.

## T223: training-only teacher complementarity
Predeclared confident teacher probability ≥.80 or ≤.20 at T=2; sparse uncertain [.35,.65] and opposite vote. Exact alignment 354,220 legal OOF positions.
- T208 contextual teacher selects 1,398 (0.395%): 904 correct vs sparse 494 (64.66% vs 35.34%, net +410). Positive all three folds and both label/source groups.
- Three-teacher consensus selects 272 (0.077%): 218 correct vs sparse 54 (80.15% vs19.85%, net +164), positive all folds and label strata.
- When sparse and T208 are both confident, sparse wins 147/166. Keep sparse supervision elsewhere.
Selective distillation is a prospective hypothesis, not yet a student improvement.

No raw text, annotations, predictions, private identifiers, training-derived hashes or binary assets in this report. Current best tested compact challenger remains T212; production unchanged.