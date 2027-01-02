# T307 — matched-size domain transfer

Training-only audit: for each original source-group outer fold and each domain (wiki, Tatoeba, chat), remove all groups containing target-domain examples from the complement. As control, remove non-target source groups chosen by fixed deterministic hash, matching the number of trusted training positions. The 36 hard-label b20 runs (three domains, three folds, two arms, two seeds; fixed ep4, p06, threshold −0.3) predict the same original unmasked domain rows held out by group. No official labels/text/score used for this study.

| Domain | Held rows | Word F1 excluded (seed 6101 / 7103) | Matched removal | Within-domain support benefit (pp), 95% grouped bootstrap |
|---|---:|---:|---:|---:|
| wiki | 1681 | 80.03 / 79.23 | 85.25 / 85.20 | +5.22 / +5.97; [5.09, 6.10] |
| Tatoeba | 1582 | 93.97 / 93.59 | 94.98 / 94.84 | +1.00 / +1.25; [0.79, 1.47] |
| chat | 666 | 90.45 / 90.46 | 91.38 / 91.34 | +0.93 / +0.88; [0.46, 1.35] |

This supports broad, natural prose coverage as a priority. It does not establish that adding arbitrary Wiki-like examples improves a new model or the official benchmark; the matched controls have different group counts and source composition even though training position mass is held approximately equal. The public report includes aggregate counts only, no texts, labels, routing IDs or training/held predictions. No model promotion.
