# Payank T32: same-surface contextual contrast and pairwise ranking

Exploratory research pilot; **not promoted**, no official benchmark evaluation. All arms use the same from-scratch 81-feature sparse INT8 encoder, strict Payank grammar with empty spelling/context priors, and T25 shape-only abbreviation classifier. No explicit dictionary. The question is whether pairwise contrast between exact same Thai surface spellings with opposite cut labels teaches genuine context-sensitive segmentation instead of surface memorization.

## Data integrity

From 5,325 reviewed/authored training-only rows, a separate AI linguistic reviewer mined 570 conflicting-surface candidates and manually screened 34 families; only this selected subset was manually screened; annotation conflicts are not necessarily genuine contextual contrasts. The retained mined corpus is still AI-assisted/reference annotation rather than independent human gold. Authored contexts are marked separately. All 17 paired training instances (28 distinct mined contexts, 11 exact families, 10 related groups) have real original full reference tokens, verified focal endpoints, opposite label at the same internal UTF-16 offset of the exact same surface, and distinct source text. Fit: 11 mined pairs/13 contexts across 4 exact families/3 related groups. Held: 17 pairs/23 contexts across 7 groups, including only 6 mined-only pairs from 2 groups; remaining 11 authored or mixed pairs are a separate focal stress diagnostic. No authored focal training/fit row used. Evaluation reports the two held kinds separately. These tiny, overlapping pair observations are not a reliable estimate of real-word OOV performance.

Surface families are reserved by every five-character contiguous signature (or full surface if shorter). All 39 signatures from fit, held and T31 private probe are absent from training. Hard train pool 35,580 rows: remove 1,158 for signatures, 59 for exact normalized prior T31 held text, and 2 more for independent reference-text containment in either direction at length >=32. The preliminary run was interrupted before held/final selection when containment check found these two rows; all reported arms retrained from scratch on the corrected partition. Exact normalized and >=32 containment overlaps checked against independent and prior held challenge, not official test. No pseudo training, no official input/labels loaded. Independent 165 fit and 174 held remain separate. Lexical signature reservation is a conservative surface-family proxy, not proof all related semantic or morphological variants are absent.

## Matched 2x2 intervention

All five arms train identical core corpus with same source/review mass, deterministic order, optimizer and five maximum epochs. Baseline no added updates. For augmented arms, 8,192 extra updates (4,096 pairs with balanced positive/negative orientations) per epoch, each weight 2.5. Sample related groups equally, then pairs within group. This means roughly 241 presentations of each pair per epoch on average (482 updates total across its two positions/orientations); unequal counts from group balancing. Deliberately strong emphasis on a very tiny set can memorize examples. Natural control fixes one randomly selected source/review/label-matched positive and negative position per mined pair; it repeats those same control identities with matching schedule.

- Natural replay: individual positive/negative natural control positions.
- Context replay: individual genuine same-surface cut/join positions.
- Natural rank: pair differences of matched natural controls, positive and negated copies; common features algebraically cancel.
- Context rank: same ranking loss on genuine same-surface opposite-cut contexts. Shared identity feature IDs cancel; nonshared context features must drive pair difference. The rank samples have two feature vectors per update, so compute is matched between rank arms, not necessarily between rank and replay objectives.

Checkpoint and threshold selected only using independent fit (85% equally weighted Thai-only word micro F1/source macro) and mined fit pair group-macro both-correct (15%); threshold grid -1.5 to 2.0 by 0.25. Held metrics only after all five checkpoints and quantized weights frozen. Focal pair success means both opposing internal cut decisions correct; it does not require every cut/endpoint in the focal span. Full-span exactness is separately measured from real runtime outputs.

No runtime dictionary, private reference rows, lexical identities, pair vectors, predictions, or official benchmark data is distributed. Source scripts require original private pinned corpus/curation and original T25/T31 directory layouts; they are methodological transparency, not an independently reconstructable dataset.

## Mechanistic audit

For the 17 mined train pairs, the multiset intersection of the 81 hashed feature IDs per side cancels a mean 42.71 feature occurrences (range 24–62) in the pair-difference vector. Mean exact same-slot overlap is 27.53 out of the 41 legacy features and 15.18 out of the 40 additional features. This precisely measures shared hashed-ID cancellation, including possible collisions; it is not a claim of semantic representation.

## Frozen results

All arms have the same 1,347,217 core legal training positions; no natural control source-label fallback was required. Runtime bytes 1,103,719–1,103,722, below floppy cap. Each frozen checkpoint passed original SHA256, byte limit, lossless roundtrip and independent JavaScript boundary parity: 8,639/8,639 broad fit/held decisions plus 90/90 focal positions per arm; maximum score difference 9.54e-7.

| Arm | Fit both /11 | Held both /17 | Held mined both /6 | Held authored or mixed both /11 | Held rank /17 | Independent full-text macro fit / held |
|---|---:|---:|---:|---:|---:|---:|
| Base | 4 | 2 | 0 | 2 | 9 | 86.77% / 88.48% |
| Natural replay | 4 | 2 | 0 | 2 | 9 | 86.61% / 88.43% |
| Context replay | 6 | 2 | 2 | 0 | 8 | 85.66% / 87.57% |
| Natural rank | 4 | 2 | 0 | 2 | 9 | 86.69% / 88.48% |
| Context rank (fit winner) | 6 | 2 | 2 | 0 | 8 | 85.71% / 87.57% |
| Prior T25 reference | n/a | n/a | n/a | n/a | n/a | 88.22% / 90.50% |

Each held pair is one opposite boundary-label position, not necessarily an independent family. All five also reached exactly 2/17 pairs with *every* focal span internal cut and endpoints correct in both contexts. Mined-only subset has only two related groups and cannot support a broad claim. T25's prior exposure to original corpus pair rows makes any same-surface OOV comparison invalid, so reference shown only for independent broad corpus.

Fit selects a lower threshold for contextual arms (-0.25 versus +0.5 natural/base), producing a cut bias: held cut correctness 16/17 and join 2/17 versus natural 9/17 and 5/17. Context rank's threshold-independent held rank accuracy actually falls from natural rank 9/17 to 8/17, mean cut-minus-join margin +0.046 to -0.086. Independent held unknown exact word recall (relative to original hard gold-token pool): 13/81 for contextual arms versus 21/81 for matched natural/base. Hence improvements on mined subset do not generalize across held contexts, broad score drops ~0.91 pp compared with natural rank, and no arm promoted. The mechanism cancels shared hashed feature occurrences, including many local slots; this pilot does not provide evidence that the remaining feature weights capture shared abstract contextual cues from 17 pairs.

Speed audit on the previously fixed 100-sentence/7,146-character sample, three fresh Node processes and seven warmed repeats per process, same pinned cloud CPU: context-rank median 54.221 ms vs T25 27.649 ms; per-sentence p95 0.811 vs 0.502 ms. Archived research implementation, not a lower bound or Mac result.
