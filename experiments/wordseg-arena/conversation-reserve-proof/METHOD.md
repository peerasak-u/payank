# Fresh conversational reserve diagnostic

**Purpose:** descriptive independent domain QA, not model promotion or official benchmark. This is a frozen record of a completed evaluation; saving did not rerun inference or tune any model.

## Data scope and independence

Four fresh group-held conversational reserves: Tatoeba 22, MASSIVE 24 (one annotated abstention excluded), LOTUSDIS 20, OASST2 25, total 91. All raw text SHA-256 values were checked against the manifests at evaluation time. All gold token strings rejoined exactly to raw text, and 91 text hashes were unique. For OASST2 only, raw and reviewer manifests were joined by matching row ID, text hash and tree group. Recovered Wiki reserve was excluded because its previous fragments could have been seen historically. No official benchmark inputs, labels or predictions were read. No row-level text, IDs, or predictions are retained here.

## Runtime and metrics

Frozen standalone JS inference, not a surrogate: C2+lex and S10 executed their packaged node loader's tokenize(text); T17 control and repair executed their deployment runtime's tokenize(text). All predictions rejoined exactly to the raw input. Runtime configuration and thresholds were unchanged. Each source was evaluated separately and the four source F1 values were averaged with equal weight.

For each gold/predicted token list, walk Unicode code points (not bytes). Split whitespace inside each token and exclude whitespace-only spans. Word correctness requires both span endpoints to match. Boundary correctness requires the same internal cut offset between two non-whitespace characters; text endpoints and whitespace-adjacent cuts are excluded. Exact means equality of the entire non-whitespace word-span set per row. For either metric save integer counts [true positives, predicted count, gold count]. Source/micro F1 = 200 * TP / max(1, predicted + gold). Macro F1 = arithmetic mean of the four source-level F1 values. Micro sums counts across all 91 rows before computing F1. Exact count is the count of rows where gold and prediction word-span sets are equal; macro exact % gives sources equal weight.

## Aggregate summary (source-macro F1)

| Frozen runtime | Word F1 | Boundary F1 | Exact rows |
|---|---:|---:|---:|
| C2+lex | 89.6435% | 95.2451% | 47/91 |
| T17 control | 91.0301% | 95.9443% | 53/91 |
| T17 repair | 91.1171% | 95.9081% | 55/91 |
| S10 | 89.0568% | 95.1158% | 44/91 |

T17 repair shows +1.4736 percentage points source-macro word F1 relative to C2+lex on these conversational examples. However, the matched repair vs control comparison improves only +0.0870 pp word F1, decreases boundary F1 by 0.0362 pp, and increases exact by two rows. The wider T17 change is more visible than the specific repair ablation; the sample is small and the labels assistant-reviewed. This diagnostic is not an official score, a generalization guarantee, or a promotion criterion. No training, model selection, thresholds, or corpus changes followed from these reserve metrics.
