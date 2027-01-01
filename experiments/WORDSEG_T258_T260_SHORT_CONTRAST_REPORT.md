# T258–T260: contextual focal contrast and selective partial-label QA

## T258: partial supervision analysis from T254
T254 original 28 eligible high-author pairs yielded 12 unanimous high focal contrast pairs (including2 strict full pairs). Predeclared partial extraction retains both rows, only positions all three reviewer/author labels agree, masks all others. 24 rows, 521 legal internal Thai-safe EGC positions, 507 unanimous S/L (97.31%), 14 disagreements all surrounding context. Focal30/30, other target72/72, context405/419. **Only five actual SHORT contrast offsets in five compound-vs-syntax pairs** (10 row slots); LONG contrasts15 offsets across12 pairs. Derivation5 pairs S0/L8, nominalization1 S0/L1, compound6 S5/L6. Both strict full pairs have no SHORT contrast, all five SHORT contrasts focal-only. First41 feature schema, active31, label strata00=326,10=11,11=170. No overlap/independent soft target check yet, not training-ready.

## T259: new specifically SHORT-changing cohort
Fresh independent author under T240 contract, genuine same-surface different SHORT-cut context pairs. Feasible cap14 eligible pairs (28 rows), four additional author-uncertain pairs excluded before blind raw review; no forcing larger quota. Two independent blind rubric reviewers, no author pairing/intent shown. All84 author+review records (28×3) exact structurally valid; original freezes/hashes checked. A all28 high, B25 high/3 uncertain.
- 11 pairs all six judgments high.
- Strict exact whole-pair consensus6/14 pairs (12 rows), meaningful SHORT contrast on each.
- Focal unanimous high10/14 pairs including four additional focal-only pairs, all ten preserve actual SHORT AND LONG contrast, one relative focal offset per pair.
- Lexicalized vs syntax category strict5/focal inclusive8/eligible9; name-vs-syntax1/2/2; name-vs-compound0/0/2; lexicalized-vs-name0/0/1.
- 28 rows triple exact S21, L21, both19 including uncertain; all-high25, triple exact S19/L18/both17; five isolated strict rows discarded because mate not strict.
Descriptive comparison to T254 targeted authors/candidate distributions differ, not causal. Focus explicitly on actual SHORT contrast appears viable for QA, not proof of model accuracy.

## T260: exact partial supervision planning
Retain all10 T259 focal-agree pairs/20 rows, distinct target surfaces and both rows. 487 legal positions, 479 unanimous (98.36%); focal20/20 balanced 10 no-cut S/L00 +10 both-cut11, other target62/62, context397/405, eight masked context disagreements only. Label strata00=304,10=4,11=171. Ten actual SHORT and LONG relative focal contrasts; six strict and four focal-only. Exact first41 feature schema active31. Combined T258+T260 prospectively 15 genuine SHORT paired contrasts before overlap/target checks; no training-readiness until those guards pass.

Aggregate only. No texts, author labels/pair identities, predictions, private map hashes or learned weights published. No scoring/training/held/official evaluation; T226 retired, T212 remains best verified challenger, production unchanged.