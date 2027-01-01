# T238: lower-confidence training-label audit

Prospectively expanded focal-boundary audit using the exact prior aligned natural training slice, after excluding 234 prior audited rows/families/text identities. Lower confidence margin .05 (instead of .10), original S=L=0 joins, teacher cut vote. Feasibility cap before annotation: 87 distinct audit rows (15 both-cut, 72 one-cut) and 29 same-domain/near-length controls, 116 total. Two independent raw-only blind reviewers; original labels and teacher predictions hidden until both freezes.

- Exact S/L agreement 84/116, both-high exact 75/116. **All 75 affirm original S=L=0, zero conservative corrections.**
- Strict both-cut 7/15; strict one-cut 40/72; controls 28/29, all agree with existing annotation.
- 24 rows either uncertain and 17 both-high disagreements excluded. Marginal SHORT agreement 85/116, LONG 114/116, category 86/116.
- Both teachers cut incorrectly on all seven strict consensus-both-cut rows; sparse correct on 35/40 strict one-cut rows, contextual teacher 5/40.
- Exact raw identities, focal UTF16 offsets/internal grapheme boundaries, original labels, OOF alignment and selection binding verified.

Lower confidence does not justify blanket relabeling. This is an enriched training-only diagnostic, not a population label-error rate or benchmark score. No dataset modified, no training or held evaluation. No raw text, labels, predictions, private identifiers or learned weights in this aggregate report.