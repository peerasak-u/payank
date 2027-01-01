# T241: Prospective annotation contract comparison

84 new fictional/non-PII Thai sentences, 12 in each of seven categories, authored under the T240 prospective contract. Author 72 high, 12 uncertain. No previous held or official benchmark used. Four independently frozen reviewers on the identical raw text: two using full contract, two given only generic SHORT/LONG instructions. Different individual reviewers, corpus authored under rubric, and confidence calibration mean results are descriptive, not a randomized causal estimate or human gold.

All 336 reviewer rows plus author passed exact source reconstruction, Unicode/Thai-safe grapheme boundaries, standalone whitespace, nesting and confidence validation; zero structural invalid. Original files frozen. No model training or scoring.

| Measure | Rubric pair | Generic pair |
|---|---:|---:|
| Exact SHORT | 75/84 (89.29%) | 78/84 (92.86%) |
| Exact LONG | 81/84 (96.43%) | 76/84 (90.48%) |
| Exact both S/L | 74/84 (88.10%) | 71/84 (84.52%) |
| Both reviewers high confidence | 73/84 | 51/84 |
| Both-high exact S/L | 69/84 (82.14%) | 47/84 (55.95%) |
| Among both-high, exact S/L | 69/73 (94.52%) | 47/51 (92.16%) |
| Both reviewers + author high exact S/L | 57/84 (67.86%) | 35/84 (41.67%) |

Pair SHORT/LONG disagreement boundary counts 9/3 vs 6/8 (union denominators 516/476 and 533/474). Both exact in 64, rubric-only 10, generic-only 7, neither 3. Rubric slightly lower SHORT agreement but higher LONG and high-confidence consistency.

Per category (each denominator 12), strict author+pair:
- Compounds 7 vs 2
- Morphology 9 vs 2
- Transliterations 11 vs 10
- Thai names 5 vs 5
- Mixed scripts 11 vs 6
- Casual 9 vs 8
- Formal 5 vs 2

Predeclared candidate rule uses only author plus both high-confidence exact rubric reviews: 57 candidate rows, 27 quarantined. Generic reviewers not used to select candidates. Source/family/near-overlap checks and fixed protocol remain mandatory before any future student training. No raw text, labels, predictions, private identifiers, or weights in this aggregate report. No benchmark claim.