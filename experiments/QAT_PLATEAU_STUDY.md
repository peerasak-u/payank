# QAT plateau experiments, fit/size hypotheses and negative results
Current compact champion remains T131 60,219 bytes / 79.5136% OpenThai (full raw output parity). All studies use fit-frozen candidates, no benchmark labels for training. Only one useful predeclared cap-Pareto candidate per designated experiment scored officially; do not select on official results across checkpoints.

- T132 asymmetric loss: negative×1.2 normalized total weight, fit90.2585% at67,680B vs T13090.0787/67,725B, no official.
- T133 own teacher QAT distill (75% hard+25% soft T2) fit90.3067/63,381B, official78.4395 below incumbent, no promotion.
- T134 add four orthogonal class features in previously removed pair slots, fit90.3182/67,703B after source trim, official79.2619 below T131, no promotion.
- T135 v13 QAT/KD strict cap57,255B fit89.9905; older cap64,278B90.5905; no official.
- T136 rate controller (train-only code histogram), strict fit90.3247/60,194B, official78.9933 no promotion; long 60k training eventually collapses codebook.
- T137 literal-context dropout 10/20% negative at strict cap.
- T138 codebook tighter asymmetric levels improves float-forward-free QAT fit at over-cap; no cap improvement, no official.
- T139 rate+v13 self-distill 90.8855% fit/60,192B, official78.5796. Clear fit vs official mismatch; retain T131.
- T140 hard examples weighting fit90.4239%/60,453B, above cap234B; no official.
- T141 rate+codebook: 60,193B90.2506 fit below T136, 67,699B90.5633 alternate, no official.
- T142 same recipe fixed ep2 four train order seeds fit mean89.8186, SD.2982pp, range.6832pp. T145 held mean90.3100, SD.2871pp range.6725pp. Highest-fit seed has lowest held; no seed chosen on held/official.
- Independent validation reserve T143 natural 800 and T144 fresh 360 dev/sentinel freeze before annotation, no training. T146 pre-registration fixed candidate hashes + robust dev objective, sentinel once. No further official runs until new independent validation is available.
