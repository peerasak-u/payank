# T147–T154 — plateau diagnostics
All studies train-only or historical pre-T143 fit diagnostics, no new official/held/reserve evaluation or model promotion. Retain T131 (60,219 B, OpenThai 79.5136% previously verified).
- T147 semi-Markov span-length CRF: 57,401 B, fit 89.75837%, exact same predictions as frozen sparse control; no improvement.
- T148 detects 52/69 local-context label conflict groups (short/long).
- T149 frozen-base pairwise CRF: 58,914 B, unchanged 89.99055% fit over 785 rows, negligible pair logits.
- T150 three blind reviewers on 295 train rows; 371 candidate positions, 171 unanimous, 27 S / 41 L label flips across 60 rows; opposing groups in matched agreed subset 40→0; 196 unresolved, not silently changed.
- T151 fixed three leave-one-source-out folds x2 seeds, adaptive group reweighting: average trusted boundary F1 +0.00894 pp; 4/6 positive, mixed source effects, no reusable evidence.
- T152 exact same 324,916 training positions and feature values, only 27 S labels changed. Paired seed fit -0.2218/-0.2294 pp, 60,248/60,242 B slightly over cap; no promotion.
- T153 joint sequence CRF QAT two seeds: +0.0065/+0.0443 pp vs matched BCE but both materially below T135. Removing pair head changes zero decisions; changes came from unary training. No promotion.
- T154 historical fit projection onto representable Thai score positions + fixed non-Thai/run edges (785 rows): 0 blocked Thai gold cuts, 1 unreachable other cut; base projection 98.30% Word F1, after fixed postprocess 99.52%, actual T131 90.01% micro. This is an oracle-style structural diagnostic only, not a global postprocess bound or unseen/official accuracy.
