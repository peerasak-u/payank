# T319 — active vs matched-random annotation efficiency

Predeclared 60 hash-sampled T314 targets (20 per outer fold) matched to one new random target on distinct unseen source row roots, matched source length stratum and same frozen hard b20 seed6101 predicted SHORT cut/join. All targets are training-source only, previous review roots and overlap quarantined rows excluded; random reviewers blind to baseline and active labels. Two independent target-only reviews each.

- Active reviewed: 49/60 both-high agreeing, 22 confirmed baseline errors, 27 already-correct.
- Matched random: 56/60 both-high agreeing, 2 confirmed baseline errors, 54 already-correct.
- Paired confirmed-error indicator counts active/random 00=37, 01=1, 10=21, 11=1. 11× more confidently corrected baseline errors per selected target in this small matched diagnostic. Active selection also has more uncertainty (11 vs 4). No timing measurement and not an estimate of independent broad model accuracy.

T314 transfer failed despite finding more informative errors: data selection efficiency does not imply an unconstrained parameter update improves overall Word F1. No T319 training or official data use.
