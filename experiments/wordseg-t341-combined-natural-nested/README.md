# T341 — larger natural corpus with nested teacher preservation

Same T338 combined 34,639 manually reviewed S-only source gaps, original T278 nested teacher soft targets and T277 weighted training untouched, appended new/repeat class-prior weights mean1, fixed b20 QAT ep4 two seeds. No T335 or official test data used and no score-driven label changes. Private mixed-license weights.

Strict Word F1 new−repeat −.15229/+ .11921 pp, paired mean CI[−.14417,+.11031]; new−base −.18538/+ .26797 CI[−.08495,+.16479]. Long OOV new−repeat −.12713/+2.23748, new−base −2.44088/+2.49174. Seed inconsistency, broad gate fails. No full candidate, official evaluation or deployment. Future seed-soup test predeclared equal average of both seeds, not cherry picking.
