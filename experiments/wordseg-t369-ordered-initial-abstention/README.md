# T369 — ordered initial ambiguity hypothesis, train-only support gate failed

A general possible distinction from T358 is an ordered list of contiguous single Thai consonant plus dot markers, with consecutive ascending or descending Unicode consonants. This could be a sequence of alphabetic labels rather than a single initial abbreviation. Proposed fixed abstention on only this shape, retaining baseline decisions rather than splitting anything, no literal lookup. Preregistered before inspecting original strict training complements: require ≥5 excluded matches and ≥2 non-single-gold matches per fold, ≥20% non-single share, rest ≥95% exact; only then run grouped held test.

Train-only support:
| Fold | Proposed excluded | Exact / kept shape |
|---|---:|---:|
|0|0|186/186|
|1|0|203/203|
|2|0|201/201|

ZERO observed exclusions in all original complement inventories. No evidence that the proposed exception would distinguish actual negative contexts. Training corpus is entirely missing this prospective ambiguity class, and perfect apparent support for the existing shape does not establish safety. Stop per gate: no new integrated runtime, package, speed or held scoring, no alternate rule sweep. No T367/T364/T362 or official/retired data accessed. T358 remain research-only until fresh support.

Next defensible route: author new **training-only** balanced shape/context contrasts independently of any held examples, with alphabetic order vs nonordered initials, true initials accidentally adjacent in alphabet, same syntax in list/section labels, surrounding words/titles/context, punctuation, sentence endings; randomized lexical identities and exact reconstruction, independent blind review and mask genuine uncertainty. Hold out families and never train on prior test rows. Compare a small shape/context classifier or fixed conservative abstention learned on that distinct train corpus against the existing T25 learned merger. If semantic context cannot distinguish same-shape labels, retain ambiguity/no hard merge rather than use test-specific literals. Not a guarantee of achieving accuracy goal.

Reproducible train-only support: node train-support.mjs, code and aggregate only. No raw strings, hashes or IDs output.
