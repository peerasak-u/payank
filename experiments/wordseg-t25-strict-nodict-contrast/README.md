# Payank T25 strict dictionary-free (experimental)
Standalone Node.js runtime. The previously unused 64 spelling and 96 adjacent-spelling prior entries have been removed; no literal abbreviation dictionary is shipped. The 16-unit abbreviation classifier consumes shape/punctuation features, not exact word identity. The fixed T23 grammar and hashed sparse backbone / soft experts remain unchanged.

- Official OpenThai Word F1: **80.6304283655%**, Boundary F1: 90.6168841205%, all 40,073 rows / seven sets.
- Exact runtime size: **1,252,981 bytes**, under the 1,440,000-byte cap.
- Same-machine warmed Node median 28.515 ms / 100 sentences (three separate processes, seven repeats each); T23 27.109 ms. No model init in timing.
- Newly group-held synthetic stress: 38/66 invented abbreviation spans, 99/102 sentence-final punctuation cases kept separate. Synthetic diagnostics are not the official benchmark; ambiguous forms still fail in some cases.
- T23 retains the slightly higher official Word F1 (80.6788719490%). T25 is a strict no-explicit-dictionary research alternative, not a release or a claim of semantic understanding. Hashed character and syllable features can still memorize surface patterns.

Import `tokenize` from `./package/node-loader.mjs`. Run `node verify.mjs` to verify package hashes, size and lossless round-trip smoke tests. Raw training, held-out inputs, and official prediction rows are excluded. Aggregate results and frozen hashes are supplied.
