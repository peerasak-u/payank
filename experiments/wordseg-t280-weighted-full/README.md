# T278–T281 — nested distillation, new frozen student, and rejected alternatives

## T278: confirmatory nested distillation
Strict outer group exclusion: for each outer fold, two b18 hard-S teachers are trained on one inner group fold each and score only the other inner fold; the outer fold is never used for teacher targets or student training. Student targets are .8 hard + .2 teacher with temperature 2, matched b20 three-bit QAT four epochs, p06, fixed threshold -.3 and two seeds. Same length-associated 1.5/class-normalized gradient weight as T277. Exact unity checkpoints verified.

- Long (7+ UTF16) strict word recall gains +.744 and +.717 pp, mean +.731 pp, paired group bootstrap 95% CI [+0.480,+0.989] pp; strict Word F1 +.0258 and +.0305 pp. Predeclared gate passed.
- 7–12 recall +.765/+ .582 pp; 13+ +.427/+2.775 pp (937 occurrences, descriptive); 5–6 and 3–4 decline slightly. Trusted FP/FN 5001/2240→4709/2456 and 4970/2332→4918/2350, boundary F1 +.033/+ .018 pp.
- Descriptive, not selection: strict long raw-substring-OOV recall base→weighted 56.166→57.107 and 55.276→56.191%, both seeds positive (+.941/+ .915 pp). This is evidence within grouped own training-source folds only, not external generalization.

## T280: full new recovery candidate (actual package archived)
Using the recovered v13 exact matrix and T273 out-of-fold soft target recipe, apply the fixed weighting to all training records. Matched unweighted seed6101 reproduces T273 exactly at all four checkpoints and package files. Freeze candidate seed6101 before any independent evaluation. Actual own-model package included in `package/`, with model manifest and generic weighted QAT training source. Package 81,560 B (+385 B vs T273), rANS weights 72,174 B; seed7103 81,808 B. All four arms under 100 KB. Exact decode equality of 1,048,576 weights per arm, token arrays/roundtrip 10,698 own training raw rows, direct 329,189 finite logits and 504,093 full Float32 logits, zero mismatches. Paired CPU warm 100 raw-input timings mixed, no speed improvement claim. This package has **not** been evaluated on the official benchmark, and has no valid official F1. It is not T212 and must not inherit T212's historical 80.60% score. Current production Pages unchanged. Verify package using model checkpoint integrity utility; no official receipt exists.

## T279 fixed dual-bank, T281 rare-long weighting: reject
- T279 b21 2-bank 3-bit with fixed schedule, strict long raw-OOV +.559/+ .534 pp, mean +.547 pp CI [-.062,+1.157] pp crosses zero; actual 102,513–103,852 B assets exceed 100 KB. Strict F1 +.043/+ .196 pp, exact runtime parity, retained 2MB decoded table. Reject, no extra sweep.
- T281 hard-S rare-long (train-complement lexical frequency=1) fixed class-normalized weighting, long raw-OOV -.051/+ .610 pp, paired CI [-.216,+.794] pp, seed6101 strict word F1 -.121 pp exceeds .1pp loss cap. Reject, no extra sweep.

All actual experimental checkpoints and training-data lineage are retained in authorized private storage. No dataset, private labels, prediction rows, or third-party checkpoint is published. Need fresh independent natural evaluation before any new official benchmark run or Pages promotion. Independent human-word-gold source audit found no new broad eligible corpus; recent original publisher content remains a prospective route, not an evaluated set.
