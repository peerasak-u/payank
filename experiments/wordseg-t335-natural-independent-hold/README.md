# T335 — independent natural-source holdout after frozen T330–T332

165 new evaluation-only source rows frozen after all compared models were already trained; distinct from T329 natural train cohort and new T333 train source. Sealed raw-only official/retired overlap veto rejected zero. Two independent blind SHORT reviewers, all 165 valid, one unlocalized malformed excluded; 164 retained (Wiki50, Tatoeba55, Wisesight59). Strict both-high exact subset 77 (Wiki12, Tatoeba37, Wisesight28). Primary equal-register macro exact word F1 separately by reference; average across the six fixed fold/seed model fits, not a deployed full model. Reference annotations AI consensus, not human gold.

| Fixed existing treatment | Ref A base→new | Ref B base→new | New vs matched repeat A/B |
|---|---:|---:|---:|
| T330 hard | 85.9244→87.4110 (+1.4866) | 85.5105→87.0547 (+1.5442) | +1.3860/+1.3653 |
| T331 prior matched | 85.9244→87.2724 (+1.3480) | 85.5105→86.9513 (+1.4408) | +1.6083/+1.7042 |
| T332 nested teacher | 86.2085→87.8097 (+1.6012) | 85.7105→87.2535 (+1.5430) | +1.0610/+.9929 |

All three fixed treatments improve both references per domain and vs matched repeats; paired source-stratified document bootstrap lower bounds positive for all reference comparisons. Strict subset also improves. The predeclared own-v13 grouped diagnostic gates failed; this independent evaluation shows source/domain generalization benefit, not universal or official improvement. No variant reranking; held source retired, never train/tune. No raw, labels, IDs or per-row predictions published.
