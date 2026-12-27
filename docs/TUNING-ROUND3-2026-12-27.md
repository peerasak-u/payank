# Round 3: constrained structural calibration

The user asked to keep improving, prioritizing realistic shipping text
use cases and keeping Payank tiny, fast, and dictionary-free. Baseline for
this round is PR commit `452cd5f` (scores from `41a7d95`).

## Search and decision

The previously evaluated 300 synthetic shipping messages are now explicitly
**development/calibration data**, together with the earlier 102 authored and
74 chat fixtures. They no longer qualify as independent evaluation of a
subsequent tuned version. A search over weighted structural evidence was
performed from the unchanged candidate lattice; no words or user-specific
exceptions. Expanded constrained search evaluated **33,989 distinct weight
vectors** with 17 candidate features, 120 seeded coordinate-search starts,
including paired onsets, implicit/explicit codas, span cost, composite
vowels, potential stolen next onset, and tone-marked codas. Earlier exploratory
searches evaluated 1,923, 9,017, 13,427, and 11,719 configurations (overlap across
runs, so these counts are not additive unique counts). Full procedure in
[search-structural.mjs](../bench/search-structural.mjs), top 50 in
[search result](../bench/results-round3-search.json).

Objective combines boundary F1 and exact-record rate across three development
groups (weights .23/.17/.60 for original/chat/shipping), with a small penalty
for complexity and changes to original development accuracy. Hard-priority
penalty for regressions in 49 core development tests and the original exact
count. An earlier unconstrained candidate hit 278/300 and 88/100 in the
first supplementary test but regressed the existing `ถ้าไม่อยู่ฝากร้าน`
unit test; it was **discarded**, not accepted by changing the expected case.

Selected highest development objective after constrained search:
- global per-span cost 5 → 6.5;
- implicit closed coda bonus +2 → −1, explicit closed bonus stays +2;
- implicit paired-onset bonus +1 → +2, explicit paired onset stays +1;
- subtract one point for an explicit-vowel closed candidate with written
  tone mark. No hard boundary constraints changed; no per-word exceptions.
- precompute grammar-frame scores and tone-penalty eligibility with regex
  compilation instead of repeatedly computing them in matching.
- A more complex candidate gained one additional shipping exact case
  (282/300) but had marginally lower predeclared objective; prefer the
  simpler selected 281/300 candidate. This is the best measured constrained
  objective, not proof of mathematically global optimality.

## Results

| Dataset | Baseline exact | Selected exact | Boundary F1 prior → selected |
|---|---:|---:|---:|
| Original authored dev (102) | 101 | 101 | 99.27% → 99.75% |
| Earlier chat examples (74), now dev | 72 | 73 | 99.50% → 99.75% |
| Shipping 300, now dev | 258 | 281 | 98.11% → 99.19% |
| Supplemental synthetic 100 | 74 | 86 | 97.31% → 98.60% |
| Final sealed synthetic 60 | 51 | 56 | 98.33% → 99.21% |
| Historical external proxy 131 | 100 | 105 | 94.59% → 95.82% |

The 100 new synthetic messages were authored before this round of search
and evaluated for the discarded candidate; their predictions were not used
to select weights, but this is a supplementary reused evaluation rather
than a fresh final holdout. The additional **60 messages were frozen before
the final constrained search completed**, not opened during search.
No weights changed after the final sealed or proxy evaluations. Both synthetic
sets contain realistic shipping chat (some multi-line with masked synthetic
phones), not real customer messages, and have a single synthetic
annotation pass with no independent reviewer. No exact-text overlap with the
476 development examples or each other. Results are not estimates of actual
production accuracy; the 131 external examples are the historical small
proxy rather than a new corpus.

On the 300 development rows, 23 fixed and zero previously exact regressions.
On the supplemental 100, 13 fixed, one regression, net +12.
On the sealed 60, five fixed and zero formerly exact regressions. All 460
synthetic inputs reconstruct losslessly. Exact boundary matching can include
unknown spans, so strict recognized exact is 280/300, 85/100, 56/60.
Prior shipping errors `หน้า|กล่อง`, `ข้อ|ความ`, and `หรือ|เปล่า` now
resolve correctly; `มี|คน|อยู่` and proper names with implicit vowels can
remain ambiguous. Do not tune on these new evaluation failures.

## Size & speed

Runtime 3,120 → 3,152 bytes gzip (+32 bytes); no runtime dependency or
dictionary. Warm comparison at 500 UTF-16 units, same machine with alternating
order, 200 samples each: p95 1.594 → 1.720 ms. Short shipping p95
0.1683 → 0.1682 ms (2,700 samples each), full messages 0.416 → 0.413 ms
(300 each). Millisecond-level measurements on a shared cloud host are noisy;
no claim of a universal speedup. All 23 automated tests and package smoke
test pass.

## Reproduce

```sh
npm ci
npm test
git worktree add --detach ../payank-baseline 452cd5f
(cd ../payank-baseline && npm ci && npm run build)
node bench/search-structural.mjs ../payank-baseline/dist/phonology.js search.json
node bench/shipping-chat.mjs ../payank-baseline/dist/index.js
node bench/shipping-chat.mjs ../payank-baseline/dist/index.js --full
node bench/shipping-chat.mjs ../payank-baseline/dist/index.js --round3
node bench/shipping-chat.mjs ../payank-baseline/dist/index.js --sealed
# The external proxy: see BENCHMARK.md; run npm run bench with the pinned files.
```

Data: [supplemental 100](../bench/round3-holdout-100.json),
[final sealed 60](../bench/round3-sealed-60.json).
Detailed output: [shipping short](../bench/results-round3-shipping-short.json),
[shipping full](../bench/results-round3-shipping-full.json),
[supplemental](../bench/results-round3-holdout.json),
[sealed](../bench/results-round3-sealed.json),
[external aggregate](../bench/results-round3-external.json).

This is Payank syllable quality only, not Jaana note accuracy or NLP semantics.
