# Overnight Thai word segmentation experiment record

Original target: >80.00% official OpenThai2.0 WordSeg seven-set macro Word F1, standalone raw runtime ≤1,000,000 bytes. 85% stretch. At 07:13 ICT user explicitly raised raw limit to floppy disk size; V36 uses conservative 1,440,000 raw byte cap. Historical 1 MB and expanded floppy results are separate. Selection and tuning solely independent dev, official evaluation after freeze; exact JS replay, pinned benchmark 08fb0d91d870da6ed3acb7bf2a5f676e88697ea0.

Original V5/V6/V7 rejected without official scoring after one exact normalized overlapping TUD row in independent wiki-new source. Entire source removed (49,983 train / 999 dev rows); all clean reruns audited separately. Zero exact normalized overlap is not a guarantee of no semantic/near duplication.

| Experiment | Dev metric | Independent dev F1 | Raw bytes | Exact overlap audit | Official Word F1 | Boundary F1 |
|---|---|---:|---:|---|---:|---:|
| V5-clean | Thai-run | 88.81634% | 931,439 | 0 overlap | 79.00% | 89.55% |
| V6-clean | Thai-run | 88.45018% | 649,008 | 0 overlap | 77.89% | 88.85% |
| V7-clean | Thai-run | 88.12842% | 650,735 | 0 overlap | 76.63% | 88.31% |
| V8 | Thai-run | 89.38699% | 649,007 | 0 overlap | 77.16% | 88.56% |
| V9 cascade | Thai-run | 89.25468% | 649,318 | 0 overlap | 76.85% | 88.34% |
| V10 widehash | Thai-run | 89.88971% | 911,153 | 0 overlap | 78.91% | 89.35% |
| V11 Q4 hybrid | Thai-run | 91.24384% | 977,914 | 0 overlap | 78.72% | 89.46% |
| V12 orthography | Full-text | 89.11330% | 651,436 | 0 overlap | 77.72% | 88.96% |
| V13 hybrid+orthography | Full-text | 90.85318% | 980,343 | 0 overlap | 79.28% | 89.87% |
| V14 exact word auxiliary | Thai-run | 87.54161% | 649,000 | not run | not promoted | — |
| V16 source balanced | Thai-run | 90.25811% | 649,005 | 0 overlap | 77.69% | 88.69% |
| V17 lattice | Full-text | 90.90033% | 961,397 | 0 overlap | 79.16% | 89.78% |
| V18 confidence gate | Full-text | 90.91864% | 962,007 | 0 overlap | 78.93% | 89.67% |
| V19 balanced hybrid | Full-text | 91.15301% | 962,024 | 0 overlap | 79.31% | 89.80% |
| V20 selective lexical correction | Thai-run | 89.37919% | 649,007 | not run | not promoted | — |
| V21 span sketch | Full-text | 91.17866% | 995,871 | 0 overlap | 79.21% | 89.76% |
| V22 feature dropout | Thai-run | 89.99260% | 649,006 | not run | not promoted | — |
| V23 balanced widehash | Thai-run | 90.58882% | 911,151 | 0 overlap | 78.78% | 89.28% |
| V24 wide Q4 hybrid | Full-text | 91.41568% | 940,067 | 0 overlap | 79.71% | 89.99% |
| V25 small complement | Full-text | 91.42876% | 982,650 | 0 overlap | 79.99% | 90.15% |
| V26 morphology wide | Thai-run | 90.48238% | 911,463 | not run | not promoted | — |
| V28 weak curriculum | Thai-run | 90.25938% | 911,157 | not run | not promoted | — |
| V29 adaptive lexical | Full-text | 91.42876% | — | not run | not promoted | — |
| V30 entity/dialect synthetic | Thai-run | 89.77445% | 911,156 | not run | not promoted | — |
| V31 local interpolation | Full-text | 91.43277% | 982,665 | 0 overlap | 80.00% | 90.16% |
| V32 prior-scale grid | Full-text | 91.43277% | — | not run | not promoted | — |
| V33 multi-scale context | Thai-run | 90.25416% | 919,564 | not run | not promoted | — |
| V34 threshold extension | Full-text | 91.43277% | — | not run | not promoted | — |
| V35 small-seed diversity | Full-text | 91.43277% | — | not run | not promoted | — |
| V36 floppy ensemble | Full-text | 91.57278% | 1,396,843 | 0 overlap | 80.15% | 90.23% |
| V37 expected word F1 | Full-text | 91.60241% | 1,398,980 | 0 overlap | not scored; V36 passed | — |

V5 nolex fixed control: 78.43% official, 863,513 bytes; not an official-score-selected configuration. V15 and V27 mixed precision: no independent full-text dev improvement, no promoted runtime or official score.

Highest verified original ≤1 MB result: V31 local interpolation, 80.00% (unrounded 79.9991054090%), 982,665 raw bytes; Boundary 90.16%. Highest verified expanded-cap result so far: V36 floppy ensemble, 80.15% (unrounded 80.1488259855%), 1,396,843 raw bytes, Boundary 90.23%. Descriptive results, not retroactive official-score-based calibration.

Under original 1 MB cap, V31 official displays 80.00% but unrounded macro Word F1 is 79.99910540899866%; strict >80.00% did not pass. V31-equivalent-fast is engineering-only (983,084 raw bytes, identical all 2,741 independent dev tokenizations and all seven official prediction digests, exact same score). Expanded floppy-disk cap passed: V36 80.14882598548589% unrounded, official display 80.15%, 90.23% Boundary F1, 1,396,843 raw bytes, zero exact normalized overlap, all 40,073 official examples actual standalone JS. 85% stretch was not achieved. V37 expected-Word-F1 decoder is a prepared independent-dev/audit-only alternative, deliberately not officially scored once V36 passed.

Thai-run dev and full-text dev measure different scopes; do not compare these percentages directly. Official score uses all non-whitespace spans. Detailed artifact manifests, hashes, aggregate official results and audit proofs are in the corresponding experiment artifacts folders. No official test rows, per-set errors, predictions or training labels are committed.

