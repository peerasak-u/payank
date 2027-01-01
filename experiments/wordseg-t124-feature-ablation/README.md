# T124 controlled b18 feature-family ablation, fit only

Fixed v11 training, T114 jointly trusted S/L matrix, 291,820 legal supervised positions across 9,513 rows, hard-S targets (identical labels and examples for all arms). Same zero-initialized 262,144 coefficient slots, seed 6101, eight teacher epochs, same exact-zero 2-bit student quantizer and coordinate optimization, 4 codes and same raw weight budget 65,541 bytes; same common mixed/teacher-only objectives, fit threshold grid, old parity-fit/ten equally weighted frozen fresh fit cohorts T54…T99. No official or held. All41 (41 contribution slots) and three predeclared removals:
- dropPairs: columns 31–40, bilateral literal rolling character ngram pairs, retains unilateral 1–5 character ngrams and all other features.
- dropSingle: columns 21–30, unilateral literal rolling character ngrams, retains their intermediate values needed for bilateral pairs.
- dropContext: columns 2–5, 14–20, explicit syllable context neighboring hashes/pairs and crosses of local hashes with neighboring syllables/pairs (still retains indirect context in other local features).

Exact columns/semantics in feature-config.json; static_runtime.py modifies original runtime's individual contribution calls, not shared weight buckets. Train teacher, student target scores, coordinate forward/inverted index all skip same columns. No new runtime dictionary or feature family. The ablation reduces contributions, NOT table width. Teacher all41 reproduces T114 hardS trained float SHA and the selected teacher-only/mix student weights bit-identically. NumPy C-contiguous layout ensures identical sum order for original distill baseline.

Mechanically checked all 295,630 legal boundaries in the 9,513 own-train raw rows with independent extraction and static runtime score output (including excluded mask positions for parity only), all 291,820 trusted matrix rows and all 41 feature hashes + two labels byte-exact; all teacher/selected student runtime scores exact Float32. Large hash collision overlap: dropPairs 254,956 kept/dropped shared buckets; dropSingle 194,804; dropContext 253,275. Eliminating buckets rather than contributions would incorrectly omit kept features. No inference speed or memory claim from operation count; static runtime avoids per-boundary mask lookup.

## Fit results

| Arm | Retained contributions | Occupied buckets | Float ep8 fit | Best compact fit | Best compact trimmed rANS bytes |
|---|---:|---:|---:|---:|---:|
| all41 |41|262,137|90.8508%|90.1574%|69,034|
| dropPairs |31|261,542|91.2965%|90.1968%|77,379|
| dropSingle |31|262,102|89.8329%|87.8187%|67,233|
| dropContext |30|261,676|90.9766%|89.5822%|79,655|

The dropPairs float fit improved +0.4457 pp, compact teacher-only ep2 +0.0394 pp versus T117, but at 77,379 B; not a win within the size cap. Disk size uses actual lossless rANS + conservative source trim identical to T117, not estimates. Across all 32 candidate checkpoints, each calibrated by the same fit-only grid, size-aware Pareto includes:
- 77,379 B dropPairs-teacher-ep2, fit 90.1968% (exceeds T117 cap).
- 69,034 B all41-mix-ep0, fit 90.1574% (same T117 baseline).
- 62,046 B dropPairs-teacher-ep0, fit 89.8080% (−0.3494 pp, ~10.13% smaller than baseline).
- 55,977 B dropSingle-mix-ep0, fit 87.3497%.

No replacement at fixed T117 disk cap. Smaller dropPairs 62,046 B gains T92 names +4.19 pp and T99 objective +2.06 pp but loses other fit cohorts. Bilateral ngram pairs may act as memorization-heavy features for novel names, a hypothesis for future controlled tests (not validated by held or official). Distill compression matters independently of float teacher fit; additional unfilled buckets do not guarantee improved entropy. No user-facing runtime speed claim made; benchmark required.

Aggregate/code only, never public raw labels/features or intermediate float arrays unless authorized. Files: feature-config.json, occupancy-aggregate.json, teacher-fit.json, frozen-fit.json, target-aggregate.json, pack-aggregate.json, trim-aggregate.json, budget-aggregate.json, *parity-aggregate.json. Current candidate artifacts in teacher-final, final, trimmed, budget-packages (all own weights). 
