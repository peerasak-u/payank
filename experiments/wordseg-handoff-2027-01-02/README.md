# Payank WordSeg — developer handoff (2027-01-02)

The research run is handed back to the primary development team. The release, experiment branch and research measurements are distinct. This handoff does **not** claim the >81% goal is achieved.

## Start here

- Branch: `experiment/wordseg-clean-night`.
- Existing public demo: https://peerasak-u.github.io/payank/ (T131, 42,587 stored bytes).
- Pinned evaluation: the same seven OpenThai datasets (BEST, ORCHID, Thai-TUD, Thai-PUD, Wisesight-160, VISTEC, Khammoon), 40,073 texts; equal-set macro Word F1 is the primary metric. Use the exact published scorer and dataset revision, fixed word-token convention, no test-derived selection. Target >81%, stretch 85%; dictionary-free, small footprint (preferred <=100,000 stored bytes), low latency, native Thai structural grammar retained.

| Model | Exact official Word F1 | Boundary F1 | Stored bytes | Status |
|---|---:|---:|---:|---|
| T131 | 79.5136% | 90.20% | 42,587 | Existing public demo |
| T340 | 79.6105181472% | 90.2435217796% | 84,435 | Best verified official result; frozen, not the demo |
| T465 | 79.0007287931% | 89.8178683% | 79,009 | User-requested one-time benchmark, lower than T340 |

[T340 pinned official evaluation receipt](../wordseg-t340-natural-distill-frozen/official-eval/evaluation-receipt.json); [T340 implementation/recipe](../wordseg-t340-natural-distill-frozen/README.md). The exact T340 package was separately backed up and verified. Private backup is available to the project owner; mixed-source derived weights must not be made public without license review. Main/Pages were not changed by the recent research.

## Read the evidence before restarting

[Research decision record T430](../wordseg-t430-research-decision-record/README.md) is the comprehensive prior synthesis (T335–T429). Distinct manually reviewed natural-source cohorts T335/T343 showed approximately +1.0–1.6 points independent source-fold Word F1 gains vs controls, with important limitations: AI consensus labels, previously retired held sets, not full-model certification or primary benchmark improvement. Full T345/T361 were not eligible for official scoring because independent confidence/safety requirements failed. T340 remains the best actual verified score. Khammoon's own test set uses a different granularity, so inspect each set descriptively; do not change macro weights, use test-specific modes, or redefine the target.

| Recent mechanism | Actual result | Decision |
|---|---|---|
| T446 capacity ceiling | C16 vs C4 +1.45 pp internal; 20 MiB float teacher only +0.26 pp vs C16 | Optimization helps some; simply enlarging capacity is not supported as a solution |
| T449/T452 duration and projection | 16-pass ~96 KB; uniform projection ~73 KB with close FIT telemetry | Compression signal only, not independent accuracy |
| T464 reverse transfer | Matched original-source Word +0.26 pp, interval crosses zero | No promotion |
| T469/T470/T471 | Signed hash worse; warm replay preserves old fit better; protected residual improves new synthetic FIT, but no independent proof | Do not mistake FIT for transfer |
| T478 selected-gap blind QA | 492 trusted unseen gaps; T340 boundary F1 97.215%, candidate seeds 97.475% / 97.215%, gate failed | No promotion |
| T482 gradient cancellation | Cross-group signed cancellation under 1% despite shared buckets | No support for structural/literal isolation on that diagnostic |
| T487/T488 actual nested pooling | Redundant literal magnitude readiness passed; trained saturation loses ~0.19–0.21 pp strict FIT and exceeds 100 KB | Reject fixed pooling mechanism |
| T490 actual adaptive global integer codebook QAT | ~93 KB (3.5% smaller); FIT Word +0.080/+0.053 pp; quantization-distortion and cut safety fail | Interesting compression direction, no selection or promotion |

All recent values above other than explicitly labeled official table are internal FIT/source diagnostics, not benchmark claims. See exact safe reports and code in the numbered experiment directories; T488 and T490 include matched controls, deterministic seeds, packed/native parity and empirical timing. The experiments were saved to the branch, including negative results.

## Acquisition and next path

The bottleneck is fresh, varied original Thai text plus defensible segmentation labels and source-disjoint validation. Two recent rights-qualified metadata leads did not have enough coherent standalone paragraphs under the frozen acquisition rules: T485 Programming.in.th editorial source (119 verified documents, 36 usable candidate roots/52 possible passages), T492 older Thai blog (176 selected, 54 candidate roots/86 possible passages). No model trained on either or on the retired held material. Aya T480 metadata range budget was exceeded; T484/T486 blog title provenance could not be established; further education/lifestyle metadata lanes found no qualifying source (per-content restrictions, unverified original/non-AI provenance, insufficient independent roots). Do not reuse those rejected source cohorts by lowering the predeclared gate after observing results. See T430 and T480–T492 reports.

Priority order for the primary team:
1. Secure new original human-written Thai text with clear reuse rights and source/author diversity, plus independent validation families. Keep training and evaluation partitioned by source root; de-duplicate and perform blind, consistent SHORT/LONG annotation with explicit uncertainty. For Thai compound/name/loanword and contextual boundaries, review wrong extra cuts and missed cuts separately, including short-word retention and long raw OOV. Cover English, digits and abbreviation formatting appropriately.
2. Compare fixed same-data/contact-free controls that isolate optimization, representation and supervision; the tiny package goal remains important, but do not train directly to the official benchmark. New architecture or teacher hypotheses need independent QA before selecting them.
3. Use exact packed runtime scoring, size (all stored assets) and warm CPU timing, including wrong-boundary safety. A new release must improve independent held results and then pass the exact frozen official benchmark; verify Pages only after deployment. Do not publish benchmark/train corpora, raw labels, individual predictions, or ambiguously licensed derived packages.

## Reproduction and evidence locations

- [T430 research synthesis](../wordseg-t430-research-decision-record/README.md)
- [T446 capacity](../wordseg-t446-capacity-ceiling/README.md)
- [T449 duration](../wordseg-t449-duration-full-fit/README.md)
- [T452 projection](../wordseg-t452-support-adaptive-qat/README.md)
- [T478 gap safety](../wordseg-t478-selected-gap-held-safety/README.md)
- [T482 cross-group cancellation](../wordseg-t482-cross-group-gradient-conflict/README.md)
- [T488 nested pooling](../wordseg-t488-nested-pooling-qat/README.md)
- [T490 codebook](../wordseg-t490-global-codebook-qat/README.md)
- [T492 source extraction](../wordseg-t492-bact-original-prose/README.md)

Research handoff complete. Preserve T131/T340 as fixed controls; continue on the experiment branch, not by changing the published demo to an unqualified candidate.
