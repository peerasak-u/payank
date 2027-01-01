# T275–T276 — long-word data and matched augmentation

The T274 error audit motivated a narrowly targeted dataset. Two authors independently produced 120 original natural-style training sentences with legitimate long SHORT tokens and nearby genuine short-word boundaries. Two independent blind reviewers per text applied the SHORT/LONG contract, with all-three high confidence and exact full-row S/L consensus required. These are AI-authored and AI-reviewed, not human gold.

- 104/120 all high; 118/120 exact SHORT; 110/120 exact LONG; 108/120 exact both; 102/120 high exact both.
- Novelty guard against 10,698 recovered v13 training raws and all 40,073 pinned official raw texts only: 77 target surfaces already occur in v13, two cohort duplicates, 41 raw-eligible. Intersection with strict review: 37 eligible rows, 36 target lengths 7–12 UTF16 and one >=13. No exact/near official raw overlap found in eligible selection. Prior lost registries prevent claims of historical coverage beyond this guard.
- 598 legal trusted new feature positions, 412 00 and 186 11. No raw corpus/labels distributed; full private cohort and review checkpoint saved.

T276: fixed 3-bit b20 p06 ep4 two seeds, same three v13 group-held folds as T274, hard SHORT labels. Matched control appends equal-count repeat positions from each training complement, exact S/L-strata target sequence; new arm appends 598 independently reviewed new positions. No held/official data, threshold sweep, or model selection.

| Seed | Strict Word F1 base / repeat / new | 7+ UTF16 recall repeat / new | Long recall delta |
|---|---|---|---:|
| 6101 | 89.7484 / 89.5945 / 89.5964 | 80.7662 / 80.9373 | +0.1711 pp |
| 7103 | 89.6616 / 89.6865 / 89.6930 | 80.7794 / 80.6609 | -0.1185 pp |

8,445 strict rows, 7,513 group clusters. Paired group-bootstrap mean long-word recall delta +0.0263 pp, 95% CI [-0.1210, +0.1746] pp; gate failed both-seed/nonnegative CI and seed6101 overall F1 vs base. Targeted data quality is high, sample size small and benefit not established; no promotion or official score. Actual model checkpoints retained privately for reproducibility.
