# T32 context radius and lexical coverage diagnostic

This descriptive analysis informs a context-training pilot; it is not a new tokenizer, runtime dictionary, human-gold evaluation, or official Word F1.

## Local context collisions (reviewed/authored hard training only)
On 5,325 reviewed/authored rows (186,368 legal Thai adjacent-character positions), compare the same left/right character strings with different cut labels. A normalized-text hash group split provides an exact-string majority control; this is only a training-corpus diagnostic, not lexical-family-held.

| chars/side | windows with conflicting labels | minimum conflicting labels | held exact-context coverage | seen-context majority accuracy |
|---|---:|---:|---:|---:|
| 2 | 1,361 | 3,562 | 32,667/38,400 (85.07%) | 97.06% |
| 3 | 533 | 1,325 | 23,538/38,400 (61.30%) | 98.52% |
| 5 | 122 | 138 | 13,332/38,400 (34.72%) | 99.71% |
| 8 | 34 | 34 | 8,567/38,400 (22.31%) | 99.86% |
| 12 | 5 | 5 | 6,097/38,400 (15.88%) | 99.98% |
| 16 | 2 | 2 | 4,602/38,400 (11.98%) | 100.00% |

Larger exact windows reduce observed collisions but rapidly become sparse. Collisions may be actual ambiguity or inconsistent annotation; long windows also reduce repetitions, so tiny apparent oracle error is not real-world generalization.

## T25 independent held diagnostic
Run the actual frozen T25 JS tokenizer on 174 independent held texts, 4,775 legal Thai-run boundary positions. Exact window exposure measured against all 39,976 pinned hard+pseudo raw texts (a superset of model exposure). No benchmark access or model selection.

| chars/side | seen boundary accuracy | unseen boundary accuracy | unseen positions |
|---|---:|---:|---:|
| 2 | 97.20% | 89.55% | 134 |
| 3 | 97.16% | 96.05% | 760 |
| 5 | 97.14% | 96.80% | 2,189 |
| 8 | 97.09% | 96.93% | 3,128 |
| 12 | 96.98% | 96.99% | 3,617 |
| 16 | 96.57% | 97.08% | 3,842 |

At radius 2, seen join recall 96.73% vs unseen 85.92%; seen cut recall 98.61% vs unseen 93.65%. Exact long-window novelty by itself does not sharply predict boundary errors. Both datasets have label distribution/length biases and small subgroups; comparisons are descriptive, not causal. High boundary accuracy can still produce lower word F1 when a single missed or spurious boundary corrupts multiple words. This diagnostic supports compositional/paired-context learning rather than larger exact context tables.

Source and aggregate JSON only; raw corpora, exact context strings, and predictions stay private. Scripts require the existing authorized pinned data.
