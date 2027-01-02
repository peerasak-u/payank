# T381 — exact marker-level train audit and prospective premerge routing (DESIGN ONLY)

Read both original private author and independent blind SHORT reviews only for accepted training families T370/T374. Target exact UTF16 span, old consensus no local uncertainty, exact surface/endpoint validation. Check each negative target token list is exactly its sequence of individual Thai-consonant dotted groups, not merely not-whole. Positive target exactly one token. No new label inference.

| Pool | Prior accepted pairs | Pos exact both | Neg exact all individual groups both | Individual dotted groups agreed |
|---|---:|---:|---:|---:|
|T370|49|49|42|119/140|
|T374|82|82|80|242/248|
|Total|131|131|122|361/388|

All authors exact negative marker sequence; blind reviewer exact122/131; nine negative rows differ in exact target segmentation (no case both same other convention); exclude all nine families, 122 complete dual-agreed pairs pass ≥40 pairs and ≥30 precise negatives. Group inventory private eligible-exact-private.jsonl, no raw/IDs exported. This resolves T380 marker granularity gap and supports scoped marker-arc routing without inventing labels.

## Prespecified design
One classifier, one immutable route. T342 outer-fold base model determines reachable error training families using only its own synthetic training complement, never held synthetic cases or any other base whose training includes outer held labels. Include paired family if at least one actual T25 target error is reachable (exact existing proposals). Matched other member remains protection control; exclude pairs where neither error. Original train-only selected/available positive shapes as group-root balanced preservation. Fit same previously fixed small BCE logistic context model, no literal code identities; high probability whole≥.90 selects full existing proposal, high probability non-whole≤.10 vetoes cross-marker proposals and selects existing aligned single-marker proposals, uncertain keeps exact native path. Endpoint/crossing conflicts abstain. Implement premerge traversal with exact named candidate arcs, not post-output token splits. Outside-span unchanged. No extra parameters vs T371; training-only selected pair objective and inference stage distinct.

Synthetic gate requires ≥70% reduction of reachable native whole FPs, no new FP, no pointwise true whole regression, strict exact scoped Word and negative marker recall gain, paired group-positive CI, outside-span identity; then only original strict grouped Word/OOV/runtime if synthetic pass. Full prospective independent QA before any deployment. Fixed thresholds/optimizer/group protocol in prereg.json. No fit or candidate implementation yet; await root validation. No prior independent/official data touched.

Reproduce label audit: node label-audit.mjs. Publish no private rows or reviews; code/aggregate/prereg only.

## Fixed fit and synthetic gate result: FAIL

Outer complement training error-family selection 64/74/64 (available78/88/78); positive reachable errors20/23/17, negative45/53/48, paired protection counterpart kept. All support minima passed. Held exact44/34/44 pairs, 122 complete families; original train-complement positives186/203/201. One fixed fit per fold, no tuning.

| Diagnostic target | T342 native | T358 unconditional | T381 premerge |
|---|---:|---:|---:|
|Scoped Word F1|16.943%|33.563%|42.857%|
|True whole /122|92|122|97|
|False whole /122|73|122|47|
|Negative exact marker units /361|0|0|131|

Scoped Word +25.914pp paired 10k family-bootstrap CI[+19.966,+32.188]; marker recall +36.288pp. Native false whole reduction35.62% (required ≥70%); 2 new false whole and 2 pointwise true whole losses, both T370, fail hard safety. T374 true whole58→62, false46→26 with no new FP or lost true; this is descriptive cohort variation, not a reason to select. Routing 45 marker decisions/43 true neg (95.56%), 28 whole/26 true pos (92.86%), 171 abstained. Reject, no original grouped held score, no new confidence/threshold, no official transfer. Strong genuine premerge marker exactness improvement, but context discrimination remains bottleneck.

Actual rejected private package integrated fold62,936–63,545B (+2775), 1032B gate asset, runtime Brotli6899B. 344 exact native trace/premerge route/packed/plain and raw reconstruction/EGC/standalone whitespace/outside-span checks (244 same synthetic targets +100 old fold0 **train complement raw**), zero mismatches. Warm raw100 base23.182→23.384ms, ratio1.009× (shared CPU variable). No actual original held scoring performed. Private archive reproducibility only.

Reproduce label-audit.mjs, prepare.mjs, OPENBLAS_NUM_THREADS=1 python train.py, synthetic-score.mjs, aggregate.py, package-private.mjs, runtime-check.mjs. No private predictions, labels, rows/IDs, gate weights or package released.
