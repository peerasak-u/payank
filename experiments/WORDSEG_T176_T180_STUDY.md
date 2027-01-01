# T176–T180: precision and rate-control experiments

These are research artifacts, not a new release. The compact T131 baseline remains the official-score leader in this size class (79.5136% Word F1, 42,587 stored bytes); T171/T181 is the compact alternative (79.4852%, 36,777 stored bytes). No fixed word/abbreviation dictionary is used in these compact models. All sizes are stored Node packages, not expanded RAM.

## T176: matched precision

Eight exact matched 2-bit versus 3-bit (eight levels) comparisons on historical fit data at the same seed, penalty, epoch, target data, and threshold. All eight favored the three-bit arm, by 0.255–1.095 percentage points of the historical fit objective. The prospectively selected experimental candidate p06-6101-ep4 scores 91.4636% historical fit objective, 53,844 bytes. Its matched 2-bit control is 41,263 bytes. These are not official benchmark scores. Both exact experimental packages are archived. Median warm 100-text wall time on one shared CPU: T131 18.50 ms, matched two-bit 18.94 ms, candidate 18.12 ms (not a device-independent guarantee). Runtime decodes to an expanded int8 table once.

T178 independently human-annotated news (234 rows, 9 documents): candidate 81.3933 Word F1 vs T131 81.5709, paired delta −0.1777 pp, clustered 95% CI [−1.8059,+0.8627]; vs matched two-bit +0.4229 pp, CI [−0.4457,+1.1037]. Inconclusive; no reranking; no claim of broad superiority. T177 independent four-domain reserve and one-shot criterion were frozen before prediction; no use of either reserve for training.

## T179: extra precision

Four-bit matched gains were inconsistent; four-bit p06 ep4 exceeded the 60,219 B cap (61,200 B). Three-bit p10 ep4 yielded 44,115/43,770 B and 91.3433/91.1766% historical fit objectives, but neither may replace the preselected T177 candidate. No promotion, no held/official score.

## T180: rate-aware QAT

Adaptive eight-level rate cap tested 45 KB and 58 KB; cap-compliant arms did not exceed fixed T176 candidate's historical fit objective. Best adaptive objective 91.1147% at 57,934 B. No held/official evaluation or promotion.

## Artifact boundaries

Research source, aggregate metrics, and the two exact experimental packages only. No raw training records, benchmark texts, evaluation labels, masks, per-row predictions, or private maps. Full historical numerical aggregate JSONs are stored as deterministic gzip; decompress to recover the original exact JSON for hash verification. Source scripts retain the local research-relative private input path names for reproducibility; those inputs are not part of this archive. No data used in T177/T178 can enter future training or hyperparameter tuning.

## T177: independent four-domain one-shot

600 raw source-document-disjoint ThaiTrees texts, triple-blind review yielded 64 fully strict examples. Independent D/E adjudication of all remaining 536 yielded 75 accepted (81 exact high-confidence D/E, 6 conflicts with original stable consensus). Combined 139 (35 spoken, 58 social, 23 news, 23 Wikipedia), conditional acceptance 23.17%; AI-consensus gold, not human labels. Only this frozen combined set was evaluated once.

| Model | Domain macro Word F1 |
|---|---:|
| T131 | 90.2564% |
| Matched 2-bit | 89.6919% |
| T171 old distill | 89.9549% |
| T176 candidate | 90.6502% |

T176 vs matched 2-bit +0.9583 pp, paired 95% CI [+0.2224,+1.7343], positive all domains. Against T131 +0.3938 pp, CI [−0.3294,+1.0979]; social −0.1687 pp, other domains positive. Stable partial eligible boundary F1 96.0806% vs T131 95.4333%, measured on 438 rows with uncertain boundaries masked. T176 did not pass the incumbent CI criterion for official evaluation; no promotion, no official run, no reranking or threshold tuning. The reserve is retired and remains evaluation-only.
