# T243/T245: Fixed-size data diversity and nominalization label audit

## T243: Replace true redundant hard training positions
57 T241 strict high-confidence candidate rows passed exact/near/family/raw-only disjointness guards against 3,769,159 references (208,465 distinct normalized, own training, prior source/reserve raw, official raw). 881 legal positions; 473 S/L00, 274 S/L11, 14 S/L10 eligible after active-feature novelty check (first31 vector unseen in original training). Prospectively selected 370 distinct vectors from all57 rows (338 00+32 11) by deterministic row-balanced choice to replace only genuinely duplicate hard-tail positions (same all41 feature values, S/L, local raw context, distinct original row, retained exact representative). 238 representative positions retained. No 10 donor. All labels, 1,500,552 target bytes, row/position count, order, and total training updates unchanged. Exact representative control reproduces original T197 bytes. b20, fixed two seeds/epochs/threshold, no other change.

| Seed | Base historical F1 | Substitution F1 | Base OOV recall | Substitution OOV | Bytes |
|---|---:|---:|---:|---:|---:|
| 6101 | 91.97275 | 92.04455 | 60.2667 | 62.1333 | 88,555 |
| 7103 | 91.61437 | 91.56877 | 58.4 | 59.4667 | 88,518 |

Mean historical F1 +.0131 pp (neutral); OOV recall +1.4667 pp both seeds positive. False cuts/missed cuts 267/148→258/153, 254/171→250/176. Exact decoding, packed/plain parity 785 development rows and 18,714 direct scores per arm. Contrasts with T228 append, which shifted training trajectories in both arms. Fixed-size substitution is encouraging for data diversity but no fresh benchmark claim or promotion.

## T245: Tiny targeted nominalization audit
Exact own trusted natural slice, exclude 350 earlier audited rows/families/text identities. Prospectively selected legal focal positions after surface การ/ความ, balanced existing SHORT split/join; feasible cap only 4 per stratum (8 total), no relaxation. Two independent blind reviewers used T240 contract.
- S/L exact 8/8, both-high exact 7/8; one uncertain.
- Old join 4 (all 00): 3 high exact changes 00→10, 1 uncertain.
- Old split 4 (all 11): 2 unchanged11, 2 high exact 11→10.
- All five jointly agreed mismatches classified compound; converge SHORT split / LONG join. No automatic correction or fixed runtime prefix rule.
Enriched tiny sample not population prevalence or human gold. Motivates separately preregistered larger own-training audit if vetted source exists.

No raw texts, annotations, predicted labels, private IDs or learned weights in report. No fresh held/official scoring or T226 training. Preserve T212 as best verified compact challenger and current production unchanged.