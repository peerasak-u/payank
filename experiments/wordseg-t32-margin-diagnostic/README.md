# T32 post-freeze margin diagnosis (no retraining)

A follow-up diagnostic on the already frozen T32 held pairs separates three causes of an ambiguous-boundary failure: a forbidden/nonfinite cut, correctly ranked scores that miss the fixed decision threshold, and wrong ranking despite finite scores. No official data, new tuning, or model growth.

## Focal ambiguity (17 paired observations across 7 related groups)
For each pair the same surface and internal offset have opposite labels in two contexts. Compare the signed boundary scores before abbreviation postprocessing. If cut-context score > join-context score, a threshold *might* classify that pair; if the order is wrong or tied, no single threshold can classify that pair at that offset. This does not mean one threshold will work for all correctly ranked pairs.

| Arm | Nonfinite | Both signs correct | Correct rank but threshold miss | Wrong rank | Tie |
|---|---:|---:|---:|---:|---:|
| Base81 | 0 | 2 | 7 | 8 | 0 |
| Natural replay | 0 | 2 | 7 | 8 | 0 |
| Context replay | 0 | 2 | 6 | 9 | 0 |
| Natural rank | 0 | 2 | 7 | 8 | 0 |
| Context rank | 0 | 2 | 6 | 9 | 0 |

None of these held focal pairs is blocked by the grammar/legal-position mask. All 17 have finite scores. Context-ranked training does not improve threshold-independent ranking: 9/17 wrong instead of 8/17. Neither calibration nor adding more syllable-path edges alone is a demonstrated fix.

For a context with parses differing at more than one internal offset, also sum signed margins over cuts unique to the desired parse and subtract those unique to the alternative; shared cuts cancel. This is a model-score comparison, not a semantic probability. Across 34 context observations (some repeated), natural rank prefers the desired parse in 14 and the alternative in 20; context rank 18/16, but both-context success remains 2/17. The per-context balance shifts toward cuts, while mean desired-minus-alternative margin worsens from +0.0232 to -0.0430. Endpoint checks and pair exact success remain the decisive diagnostic; tiny authored/mixed held set is not human gold.

## Input visibility
The current runtime feeds each Thai run into the boundary scorer independently. For all 34 focal context observations and each frozen T32 arm, changing an arbitrary preceding Thai clause across a space left the raw focal score exactly identical (34/34). This structural perturbation does not prove that the preceding clause was semantically useful. No actual held T32 pair had the same focal run and relative offset in both contexts, so cross-run blindness is **not established as the cause of these held failures**.

A private illustrative T25 probe previously shown to the user confirms the distinction: both competing cuts have finite scores. In one context the margins are +0.27926 and -0.76575; in the other, -0.64252 and -1.39004, with the incorrect cut ranked higher. The expert residual narrows the base disadvantage but does not reverse it. Payank's grammar already offers the intended syllable path. Changing the earlier clause across a whitespace boundary left scores -0.55322/+0.08091 identical. It is a single authored illustration, not a benchmark estimate or parameter-selection example.

## Interpretation
The next genuinely useful study should establish which disambiguating cue is visible to the scorer, annotate meaning-changing cases separately from conventional compound joins, and test contextual ranking with adequate family-disjoint supervision. Historical linguistic distinction: [Cooper 1996](https://aclanthology.org/Y96-1012/) and [Tesprasit et al. 2003](https://www.cs.cmu.edu/~paisarn/papers/hlt2003.pdf) discuss ambiguity in Thai segmentation; not directly comparable to Payank scores. No changes to the frozen models or thresholds.

Source and aggregates only. The script consumes existing authorized private partitions; no raw held text, target identities or individual predictions shipped.
