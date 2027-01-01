# T247/T249: second prospective rubric cohort and verified correction manifest

## T247
84 newly authored own-source natural-style sentences, six categories with 14 each. Explicit T240 prospective annotation contract used by author and two independent blind reviewers. Author77 high/7 uncertain; reviewerA83/1; reviewerB77/7. All 84 exact coverage and reconstruction in each, standalone whitespace, Unicode/Thai-safe grapheme boundaries, nested S/L, confidence; zero structural invalid. Source and reviewer freezes preserved.

Pair exact SHORT73/84 (86.90%), LONG68/84(80.95%), joint63/84(75%), both-high exact61/84(72.62%), both-high pair77, conditional61/77(79.22%). Author+pair exact S/L46/84, strict all-three high exact42/84 (50%). 42 quarantined; no partial salvage. Pair boundary disagreement SHORT11/LONG20, union806/740. Per category strict candidate: daily8/14, service10/14, compound9/14, morphology6/14, mixed5/14, formal4/14. Lower exact than earlier T241 cohort, especially LONG, despite same contract; these are different texts and reviewers, not a causal comparison. Shows continued need for strict independent label QA, not automatic synthetic expansion. Candidates require new overlap guard before training.

## T249
Combined strict prospective correction manifest for tiny enriched focal audits T245+T248. All 16 cases validated exact original T170 source/matrix positions, Unicode and S/L; 13 trusted prefix /3 hard social tail, zero overlaps prior corrections, T243/T246 substitutions or retained representatives.
- 9 SHORT additions 00→10 (7 prefix,2 hard social).
- 7 LONG-only removals 11→10 (6 prefix,1 hard social).
Keep separate. Future SHORT training correction should preserve original teacher soft component in prefix and hard social targets in suffix. LONG-only edits do not change SHORT target. No automatic source or matrix edits.

No held/official scoring or training from these findings. Aggregate only, no raw texts, annotations, private IDs, predictions or weights.