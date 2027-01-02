# T398 — prefit latency gate failure, stop without fitting

Frozen design SHA-256 06fa1d38b2d877b8150a3f290f9b52078494f36608062d875df9a0b8ceec46b9 copied byte-for-byte. Proposed constrained complete-path expected utility objective was NOT fitted because its preregistered actual packed runtime feasibility gate failed. No restricted oracle accuracy, certificate score, grouped outer score, official, retired, or independent evaluation. No thresholds, extra features, graph widening, or alternative timing rerun.

## Exact prefit implementation and checks

Reuse actual verified T393 source-only dense models for T342 rounded natural incumbent recipe, both seeds and actual rounded equal-seed. Native baseline cutoff -.3 and exact T315 candidate arcs. Restrict to disjoint 3-baseline-arc windows, at most 32 existing legal paths. Implement first-order independent-arc local Viterbi with bounded local topology and lazy graph/descriptor work for nontrivial windows. No second-order transitions, dictionary or lexical IDs. This is the frozen pre-score exact optimization, not a fitted model.

Synthetic exhaustive checks: 1,000 runs, 2,070 windows, 8,709 legal paths; exact objective maxima, zero-head and skipped-window parity. On strict nested nonouter fit roots (root-hash certificate held out), 139,398 window signatures and 418,907 candidate arc descriptors matched exact restricted T393/T315 reference. All 9 pool fit/cert roots disjoint; means from fit-only arcs. Actual rANS source-only weights restored exactly and sampled packaged native/direct plus synthetic candidate/direct integration parity 900 texts. No labels used for accuracy scoring.

Fixed synthetic nonzero head (diagonal +.125, off-diagonal -.03125), no fitted weights. Actual source-only compact package total 50,978–63,834 B (increment about 2,566–2,570 B); cap <=100,000 B, incremental <=5,000 B passes. Actual warm serial CPU100 deterministic fit-root sample per pool, 4 warmups, 15 alternating base/candidate pairs, paired median ratio:

| Policy | Outer excluded | Base median ms | Synthetic median ms | Paired ratio | Gate |
|---|---:|---:|---:|---:|---|
|6101|0|12.702|19.718|1.32529|FAIL|
|6101|1|15.275|19.072|1.16153|pass|
|6101|2|15.441|17.849|1.20609|pass|
|7103|0|14.045|17.449|1.1841|pass|
|7103|1|15.350|18.402|1.2211|pass|
|7103|2|14.557|17.047|1.2508|FAIL|
|rounded|0|14.714|17.194|1.2625|FAIL|
|rounded|1|16.042|20.794|1.2150|pass|
|rounded|2|14.251|18.417|1.3589|FAIL|

All-pool gate requires ratio <=1.25 exactly. Four of nine fail (near-boundary 7103/outer2 also fails); both rounded outer0 and outer2 fail. No performance averaging or retest. Synthetic head timing is feasibility only, not trained accuracy/speed. No claim of production hardware performance. Keep native incumbent unchanged. The constraint hypothesis remains untested because runtime feasibility failed; no evidence for or against its accuracy.

Private artifacts: source-only synthetic package copies and configs, fit-only derived mean vectors, raw sample indices, package manifests. Do not publish. Safe allowlist includes implementation, design, test/aggregate results only. Reproduce on authorized training environment with T393 source-only reconstruction: node test.mjs; node prepare-speed.mjs; python pack-synthetic.py; node wire.mjs; node speed-synthetic.mjs. Do not rerun to choose a different timing outcome. No fit/oracle scripts executed or created.
