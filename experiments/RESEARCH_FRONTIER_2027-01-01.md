# Payank research frontier — 1 January 2027

## Recommendation

**Keep the current released model until a release decision is made.** If the
88.6 KB experimental budget is acceptable, the most practical next choice is
the frozen T212/T197 b20 model with the exact T233 nibble-packed runtime
(and T268 browser adapter). It has the strongest verified official score in
the current tiny-model line, while retaining Payank's grammar-first,
dictionary-free inference design. This is a candidate, not a live release.

If 42.6 KB storage is the priority, keep the losslessly packaged T131 model.
The wider model buys about one point of official Word F1 at roughly twice
the stored package size. The nibble adapter halves its **decoded weight-table**
memory independently of accuracy. It does not make the stored model half
as large.

## 1. Verified official benchmark

Same OpenThai evaluation: 40,073 texts across seven corpora, arithmetic
average of corpus-level micro F1 (Avg7), not pooled F1 or sentence accuracy.
No official benchmark text or labels were used as training targets.

All figures below are fixed-mode measured Word F1 (%).

| Corpus (texts) | T131 | T212 b20 | Khammoon | LATTE Lite short |
|---|---:|---:|---:|---:|
| Thai-TUD (363) | 81.16 | 82.16 | 85.52 | 90.29 |
| Thai-PUD (1,000) | 78.79 | 79.81 | 79.90 | 84.66 |
| Wisesight-160 (160) | 82.10 | 85.04 | 82.87 | 88.37 |
| VISTEC (10,000) | 79.92 | 81.94 | 75.68 | 87.94 |
| BEST (13,072) | 78.69 | 79.05 | 82.17 | 86.97 |
| ORCHID (1,747) | 81.25 | 82.95 | 67.97 | 79.12 |
| Khammoon (13,731) | 74.69 | 73.22 | 98.33 | 82.28 |
| **Avg7 Word F1** | **79.51** | **80.60** | **81.78** | **85.66** |
| **Avg7 Boundary F1** | **90.20** | **90.75** | **91.32** | **93.31** |

T212 gains **+1.082 percentage points** in Avg7 Word F1 and +0.552 in
Boundary F1 versus T131; it improves six corpora, with Khammoon declining
1.47 points. T212 beats both comparison models on ORCHID; it also beats
Khammoon on Wisesight and VISTEC. LATTE remains materially more accurate
overall. Do not choose the best output mode separately for each corpus
and call it a single fixed tokenizer: LATTE's documented corpus-unit rule
is a separate result. Individual gold conventions differ; these differences
matter for interpretation.

| Measured size (bytes) | T131 | T212 | Khammoon | LATTE Lite |
|---|---:|---:|---:|---:|
| Model/runtime package or assets | 42,587 | 88,607 | 4,250,219 | 3,827,372 |

Payank figures are stored self-contained Node package bytes, excluding the
Node engine; Khammoon is minimal ONNX runtime files excluding dependencies;
LATTE is ONNX + dictionary + ancillary model assets, excluding engine and
Python dependencies. Earlier T131 packaging was 60,219 bytes; the 42,587-byte
representation is lossless and retains its verified score. These are not
wheel sizes, HTTP transfer sizes, process RAM or an identical packaging format.

On the same 100-text raw speed sample, matched serial warm CPU medians were
24.731 ms for T131 and 24.956 ms for T212. Separate one-thread comparator runs
on that exact sample reported about 316.7 ms for LATTE short serial and
365.0 ms for Khammoon ONNX serial (batch: 189.9 and 254.6 ms respectively).
These separate engine runs are indicative, not an interleaved cross-engine
speed guarantee or a browser/Workers latency claim.

## 2. What the evidence supports

- **Width is the validated improvement.** b20 expands the same 31-feature
  sparse hashed scoring family to 1,048,576 coefficient slots, with an
  eight-level quantized codebook, fixed score threshold and learned local
  processing; no runtime word dictionary. The matched b20 versus b18
  experiment T197 was frozen before evaluation. On the 171 strictly
  accepted, four-domain short excerpts in T207 the two-seed mean gain was
  +1.375 points (paired bootstrap 95% interval +0.553 to +2.225), positive
  in both seeds and every domain. This authorized a single fixed-seed
  official diagnostic T212. Width is supported by both kinds of evidence;
  other model changes are not implied.
- **Dataset diversity is promising, not yet a verified accuracy gain.**
  T243, T246 and T250 replaced respectively 370, 216 and 394 existing
  training positions with near-family-screened rubric-consensus candidate
  examples in matched-label/target strata. The total 375,138 positions
  and target bytes stayed fixed. T250's final historical-development
  objective was +0.116 and +0.253 points versus the original two seeds;
  frozen-vocabulary OOV recall gained +1.067 and +2.400 points. This is
  more useful than simply duplicating rows, but there is no fresh-test or
  official gain established for T250. A separate unique-slot ablation
  also improved a seed, so the causal mechanism is not just redundancy.
- **Inconsistent SHORT/LONG labels are real audit findings.** T217/T221
  two-reviewer targeted audits yielded 45 conservative compound SHORT
  additions with unchanged LONG. T222 repaired exactly those positions:
  historical objective was essentially flat (-0.019 points on average)
  while OOV recall rose +0.933 points. A later targeted nominalization
  audit (T245/T248) found 16 high/high consensus candidates: nine SHORT
  additions and seven LONG-only removals. Their enriched sampling is
  not a dataset-wide error-rate estimate; prefix spelling alone does not
  justify a hard boundary rule.
- **Exact memory saving is established independently of accuracy.**
  T233 stores two symbol IDs (each 0–7) in two four-bit nibbles per byte and
  looks up the original eight signed values. The direct nibble decoder
  retains 524,288 index bytes + 8 codebook bytes, instead of 1,048,576
  dense bytes. Fresh production Node initialization corroborated the
  ~512 KiB ArrayBuffer reduction. Stored package becomes 88,650 bytes
  (+43), with all weights exact. Paired 100-text timing over three pinned
  CPUs was neutral to faster: no meaningful observed slowdown, but not a
  guaranteed speed-up. T236 three-bit packing saves another 128 KiB
  (393,224 bytes), yet worsened p95 by 15–23% versus nibble on two cores.
  Prefer nibble as the default memory/latency trade-off.

## 3. What did not clear the gate

| Direction | Actual outcome |
|---|---|
| Same-source human LONG transfer | T214 auxiliary VISTEC transfer reduced own grouped OOF SHORT boundary F1 from 89.16% to 85.03%. Reordering in T219 reduced the deficit (90.03% control vs 89.30% human), but the reordered control also improved: order recovery is not a transfer gain. T255 confirmed all 1,600 selected source lines round-trip exactly and pass the pinned raw-copy guards; that does not imply same-source generalization or independent authors. No derivative promoted. |
| Combined student/distillation | T226 froze 285 strict short excerpts before scoring. Primary combined T225 mean +0.145 points versus T197, paired 95% interval -0.152 to +0.442; one seed negative. Secondary selective T224 averaged -0.254. The preregistered promotion gate failed. No official rerun. |
| Contrast pair ranking | T266 BCE and ranking fit all 27 in-training focal pairs in both seeds. Ranking then reduced historical objective -0.237/-0.213 points and OOV recall -6.13/-3.47 points versus matched BCE; false cuts increased substantially. Local memorization is not contextual generalization. |
| Whole-syllable feature-group dropout | T267 fixed 10% group dropout lost -0.110/-0.219 historical objective points; fewer false cuts but more missing cuts. OOV mixed. No promotion. |
| Low-rank interaction transfer | T270 nested grouped OOF interior-interval F1 improved only modestly (90.93% → 91.03% / 91.11%). This is not full Word F1. T271 transfer into distilled b20 lost -0.422/-0.266 historical objective points, at ~93 KB and with mixed OOV effects. Local factor gains did not transfer reliably. |

## 4. Data discipline and the next bottleneck

Synthetic QA is useful for improving consistency, not an accuracy benchmark.
The explicit T240 prospective SHORT/LONG contract distinguishes productive
compound cuts in S from conventional lexical-unit merges in L, while retaining
lexicalized words, proper names, orthography, punctuation/whitespace and
uncertain cases consistently. On T241 the rubric reviewers' joint high
exact agreement was 69/84 versus 47/84 with generic instructions; author
+ pair strict agreement accepted 57/84 versus 35/84. T247 accepted 42/84
with the same rubric. Different reviewers and rubric-authored texts confound
the comparison, and AI consensus is not human gold. Quarantine ambiguity,
avoid near duplicates, and freeze both conventions and split before training;
never retroactively redefine an evaluation set's gold.

The bottleneck is now **independently sourced natural evaluation and
consistent annotation**, not finding one more clever training loss. T207 and
T226 use disjoint source documents but come from the same ThaiTrees corpus
and AI consensus. They do not establish transfer to new authors, sites or
annotation standards. Build a genuinely distinct, licensed natural-source
holdout with documented provenance, source/document-family separation, frozen
SHORT/LONG guidelines and high-confidence independent labels (human agreement
where possible). Predeclare paired two-seed tests, error categories and OOV
subsets before reading results. Existing official data remains sealed for
training and tuning. Improve context-sensitive coverage in the own training
set rather than storing target word lists or gaming familiar examples.

The 85% stretch goal remains unproven under the no-dictionary, compact,
fast constraints. Current official results are ~80.6% with the wider
candidate; do not advertise a higher number until a frozen experiment
actually demonstrates it.

## 5. Release staging, not release

T268 privately stages the exact browser nibble adapter: raw standalone model
assets 99,756 bytes versus 99,023 dense; no coefficient, threshold, config,
grammar or UI behavior change. All 1,048,576 weights, 80 demos, 785 historical
raw development texts and 31,809 Float32 boundary positions match prior
dense/Node inference exactly. Local HTTP asset loading and DOM module contract
smoke passed. Real Chromium was unavailable, so browser layout, device RAM
and speed are not yet verified. Do not update live Pages, model metadata or
default until the release choice and final real-browser smoke are made.

Evidence identifiers: T131, T191, T192, T197, T207, T212, T214, T219, T217,
T221, T222, T225/T224/T226, T233, T236, T240, T241, T243, T245, T246, T247,
T248, T250, T255, T256, T266, T267, T268, T270 and T271. This note contains
aggregate findings only, no training material, prediction data, model
weights, private IDs or access paths.
