# Model package checkpoint/score binding

An experimental model is not a release merely because an aggregate report exists. Before pausing or leaving the workspace:

1. Make an exact package manifest outside the package directory (`node verify-model-package.mjs create package/ model-manifest.json`). Store the actual package, manifest, source revision and training recipe in an authorized durable private backup (or an already authorized public release artifact). Verify the backup receipt and preserve its digest. A repository report alone is not a weight backup.
2. Verify recovered package bytes (`node verify-model-package.mjs verify package/ model-manifest.json`). Stop if any file is missing, changed, extra, or a symlink. Do not recreate a package and reuse its old reported F1 unless exact file identity has been verified.
3. Before any official evaluation, freeze the candidate, source selection and independent evaluation gate. The scorer must verify the package and benchmark revision and create an evaluation receipt containing `modelManifestSha256`, `benchmarkRevision`, `scope: "official-seven-set-eval-only"`, per-set `sets` with row count and **percent** `wordF1`/`boundaryF1`, plus full-precision seven-set macro `wordF1`/`boundaryF1`. Never create a receipt from historical aggregate alone.
4. `node verify-model-package.mjs verify-score package/ model-manifest.json evaluation-receipt.json` verifies package identity and aggregate arithmetic. This is a local integrity check, not proof that a receipt is authentic, that data was independent, or that scoring occurred. Only use a genuine scorer-generated receipt after verifying evaluation provenance.
5. For Pages, verify browser adapter token and boundary parity, publish versioned assets, verify the live branch and real browser playground, and report Node stored bytes separately from browser asset bytes and decoded table RAM. No benchmark scores for an unreleased or unverified replacement.

This utility deliberately performs no upload, network call, scoring or deployment, and contains no private data, weights or benchmark rows.
