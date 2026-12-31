# T34: actual segmentation decoder with abstract spelling grammar

Use the frozen T34 direct word-vs-adjacent-concatenation Markov grammar from the sibling sequence study. It contains abstract grapheme and syllable-role transition counts, not a literal word list. No exact lexical identifiers enter the candidate score. The isolated-span score is the mean normalized class-conditional log likelihood ratio (word vs concatenation), centered by the candidate-fit threshold.

Combine it with frozen T25 boundary margins in segmental dynamic programming over legal cut positions, preserving long baseline edges and lossless mixed text. Fixed grid of weights .1–4, select solely on the existing independent natural 165 fit, report 174 held afterward. Compare unigram and order2 to isolate sequencing. No official benchmark access; repeated natural diagnostics, not a fresh human-gold benchmark.

| Model | Weight | Fit macro Word F1 | Held macro Word F1 | Held changed rows |
|---|---:|---:|---:|---:|
| T25 baseline (fit winner) | 0 | 88.2204% | 90.5011% | 0 |
| Best nonzero unigram | .1 | 88.0882% | 90.4507% | 1 |
| Best nonzero order2 | .1 | 88.1410% | 90.5067% | 3 |

Order2 has negligible held macro change (+0.0056 percentage points), lower held micro (88.3873% vs88.4661%) and lost on fit. Do not select it after seeing held. The direct sequence grammar's promising length-balanced candidate AUC does not, in this experiment, improve T25's actual segmentation. The raw JSON count table is not suitable for appending within floppy runtime; the sibling sequence study also explores fixed compact packing and geometry centering.

Diagnostic source and aggregate only. No raw benchmark, held rows, exact target identities, or predictions included. No production runtime size/speed claim.
