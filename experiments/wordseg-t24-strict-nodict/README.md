# Payank T24 strict dictionary-free (experimental)
Earlier strict model replacing the 30-entry abbreviation dictionary with a learned shape-only logistic classifier and removing disabled spelling priors. T23's learned grammar and sparse weights remain unchanged.

- OpenThai Word F1 80.6657788008%, Boundary F1 90.6353833190%; 40,073 rows across seven official sets after model freeze.
- Runtime size 1,226,518 bytes, warmed 100-sentence median 28.299 ms on the same single cloud CPU as T23 (27.931 ms).
- Authored, group-held abbreviation stress: 27/36 unseen exact, 6/18 punctuation exact, 12 false merges. The latter motivates T25; this is an archival candidate, not a recommended release.
- No literal word or abbreviation lookup is shipped. Hashed lexical features may still memorize patterns. No benchmark rows used for training or selection.

Import `tokenize` from `./package/node-loader.mjs`; run `node verify.mjs` to verify package size, hashes and lossless round-trip. Aggregate results only; no private training, benchmark or diagnostic rows.
