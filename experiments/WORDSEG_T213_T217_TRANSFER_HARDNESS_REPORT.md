# WordSeg T213–T217: supervised transfer, weighting, precision and label audit

All results here are diagnostics on existing training-only or historical development samples, not fresh benchmark comparisons. The public OpenThai evaluation set was not used for these experiments. Do not rank these against the T212 official score.

## T213: partial positive supervision
Matched 20,000 distinct gold LONG-positive positions from VISTEC TRAIN against 20,000 distinct own-training positive positions, with identical row-count distributions and equal optimizer updates. No LONG-negative labels were treated as SHORT-negative labels. Two seeds, b20, fixed four epochs.
- Historical development Word F1: repeated own positives 91.92337/91.70974%; external LONG positives 91.74868/91.90626%. Mean delta +0.01092 pp.
- Stored sizes 93,519/92,991 vs 94,808/94,871 bytes. Exact runtime parity checked.
- No compelling gain; cross-convention nesting was unproven. VISTEC TRAIN source is CC BY-SA 3.0; external raw data, labels, and derivative weights are not included.

## T214: context teacher with separate SHORT and LONG heads
Fixed three folds, shared temporal encoder (~20,290 parameters), matched own LONG-only auxiliary updates against external VISTEC TRAIN LONG-only updates (251,494 positions and 578 steps per epoch). External SHORT labels were masked. Training-only OOF SHORT boundary F1:
| Fold | Own LONG control | Human external LONG |
|---|---:|---:|
| 0 | 89.275 | 84.360 |
| 1 | 89.180 | 85.163 |
| 2 | 89.027 | 85.579 |
| Pooled | 89.161 | 85.026 |
Precision 89.017→78.062%, recall 89.306→93.354%. Source external LONG positive rate 34.659%, own SHORT 25.525%, own LONG 24.087%. Domain/convention mismatch and shared-encoder update order are plausible mechanisms, not isolated causal conclusions. No promotion.

## T215: out-of-fold hardness weighting
On original training-only OOF teacher signals, loss multiplier 1.5 for 21,151 anchored hard positions, 0.5 for 5,072 both teachers contradicting labels, 0.75 for 8,310 clear disagreements; normalize separately by SHORT strata, leave non-EGC and social tail unchanged. All-ones matched controls reproduced baseline weights exactly.
| Seed | Control development F1 | Weighted | Control bytes | Weighted bytes |
|---|---:|---:|---:|---:|
| 6101 | 91.97275 | 91.79410 | 88,607 | 84,435 |
| 7103 | 91.61437 | 91.58913 | 88,507 | 84,301 |
False cuts 267/254→250/242, missed cuts 148/171→170/184. Exact decode and runtime parity passed. Mean -0.10195 pp, ~4.7% smaller. No promotion.

## T216: wider banked table with lower precision
Original feature hashes are capped at 20 bits. Fixed b21 dual-bank mapping on active 31 feature slots (structural slots 0–20, context slots 21–30), 4 asymmetric levels [-80,-24,0,+24], sparsity penalty .09, four epochs, two seeds. This bundles width, namespace and precision; not an isolated causal width test.
| Seed | b20 F1 | b21 F1 | b20 OOV recall | b21 OOV recall | b21 bytes |
|---|---:|---:|---:|---:|---:|
| 6101 | 91.9728 | 91.3393 | 60.27 | 53.07 | 87,540 |
| 7103 | 91.6144 | 91.5486 | 58.40 | 55.47 | 87,914 |
Exact packed/raw decoding and runtime parity passed (785 historical development rows per candidate); negative across seeds. No promotion.

## T217: blinded training-label diagnostic
120 focal boundaries across 120 distinct training texts/families; deliberately enriched groups of 40 each. One AI reviewer annotated without seeing teacher outputs and original labels, then compared.
| Group | Both S/L agree | Uncertain | S mismatch | L-only mismatch |
|---|---:|---:|---:|---:|
| Teacher disagreement | 28 | 2 | 8 | 2 |
| Both teachers disagree with existing gold | 19 | 6 | 13 | 2 |
| Both teachers agree with existing gold | 38 | 1 | 0 | 1 |
All 21 high-confidence SHORT mismatches were compounds where existing gold joins and reviewer splits. In 13/40 of the consensus-wrong group, both teachers instead agree with rereview. This is one reviewer, enriched and not a population prevalence estimate. Independent second review pending. Prefer annotation-convention calibration over indiscriminate hardness upweighting.

No raw text, annotations, predictions, private identifiers, training-derived hashes or binary assets are included in this aggregate report. T212 remains the best verified compact challenger. Production Pages unchanged.
