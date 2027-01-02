# T402 — exact decoded utility loss-augmented hinge, reject certificate

Frozen design SHA-256 d581e3113f81d5880c71983614508c5610bc56a9696f8c0fddbec35cc9841486 copied exactly from pre-registration. No new inference params/runtime/decoder, no dictionary, no extra labels. Exact current T341/T342 native ep4 latent/AdaGrad states from T399 verified replay only (NOT T399 auxiliary models, and no T399 outer score exists). No official/retired/independent/grouped outer accuracy. Rejected at deterministic certificate; no pack/speed stage or rerun.

## Math, exact graph and fit-only oracle

For fixed native fit corpus F1 f0, U(P)=2 TP−f0 Pred has exact sign of aggregate F1 improvement vs native: U(P)−U(P0)=(Pred+G)(F(P)−f0). This is not probability proxy and does not imply arbitrary path ranking equals F1 ranking. V=U+shortHit−missed for protected (unit coefficients), V=U for matched plain. Complete native legal graph, every internal finite gap optional, immutable run edges and nonThai constants unchanged. Strict mask-free dot/ฯ-free fit rows only; original full BCE base unchanged. Native exact threshold argmax proved, zero margins choose no cut. Deployment-equivalent Float32 rounding from integer 3-bit sum matches runtime.

Exact O(n) oracle and loss-augmented DP with top-two prefix maxima and unique special gold-predecessor arc per endpoint. H=S(aug)+[V(oracle)−V(aug)]−S(oracle) >= actual native utility regret, subgradient cut_augment−cut_oracle via STE. No claim hinge directly differentiates discrete F1. 2,000 exhaustive synthetic protected/plain DP cases, 1,396,900 paths, exact max augmented score error 0, hinge bound tested; 11,836 off-tie derivative checks max 1.776e−10, repeated-feature surrogate finite differences max 4.688e−10. Exact full trusted matrix replay 324,916 positions. Native original fit-only parity 674,172 deployment-rounded legal scores and 24,916 tokenization decompositions. Protected oracle all six pools pass: Word +2.611–3.649pp, short +.489–.831pp and missed cuts −105 to −189, 100% recoverable currently internally split long Thai spans, 97.6–98.9% recoverable misses. This is fit-only legal oracle headroom, not OOV, not learned accuracy.

## Fixed QAT fit

Original exact native ep4 latent/accumulator state, identical strict fit-source rows, same 8 full-batch genuine quantized-forward updates for extra BCE, BCE+.5 plain hinge/N, BCE+.5 protected hinge/N. Same original regularizer, rate, projection, scale. C++ oracle flags verified exact against JS fit-only reference on all arms, hinge regret inequality checked every run/update. All saved zero-step files byte-exact native; both disabled-hinge controls bit-exact extra BCE at every step. Protected vs plain final arrays differ all six. Fit actual Word gains: protected +1.734–2.713pp, plain +1.797–2.788pp, extra BCE +1.657–2.752pp. One protected fit pool short−.131pp/missed+11: additive unit penalty is not hard guard (as prereg explicitly stated).

## Deterministic auxiliary certificate — reject

Auxiliary certificate root hash split held out of aux updates; base ep4 did see these rows originally, hence **auxiliary-fit-root novelty** proxy (not independent/base OOV). Actual outer T342 complement OOV definition unchanged but not opened. All 9 pools meet support and changed-root gates, all fail actual Word/OOV/missed nonloss. Native exact rounded arrays/configs and integer/direct certificate score parity 971,328, reconstruction 37,968; no packed trained speed/size claim because certificate stopped before pack.

| Rounded cert fold | Arm | Word F1 % | Auxiliary novelty recall % | short 1–3 recall % | missed cuts |
|---|---|---:|---:|---:|---:|
|0|native|96.7520|90.0424|98.4715|70|
|0|extra BCE|96.3277|87.9237|98.3520|68|
|0|plain|96.2031|88.7712|98.0654|84|
|0|protected|95.6744|83.4746|98.2326|79|
|1|native|96.6428|88.5312|98.5494|66|
|1|extra BCE|96.3009|89.9396|97.7108|104|
|1|plain|95.7311|85.5131|97.6881|109|
|1|protected|95.2962|80.4829|98.1868|91|
|2|native|97.0454|87.2768|98.9173|63|
|2|extra BCE|96.8068|87.0536|98.4105|94|
|2|plain|96.3010|85.7143|98.0650|113|
|2|protected|95.7726|79.0179|99.0094|66|

Rounded protected actual Word vs native −1.078/−1.347/−1.273pp, novelty −6.568/−8.048/−8.259pp, short −.239/−.363/+.092pp, misses +9/+25/+3. All constituent seed/fold Word/OOV regress and misses rise. Protected improves some short/miss metrics vs plain but loses Word/OOV further. All extra fits (including matched BCE) lose Word in all rounded cert folds. Exact metric-aligned hinge did not resolve additional training generalization/precision problem; no claim it fails universally. Native unchanged. No need to open grouped outer when certificate already blocks.

Private artifacts: indices/run gold node/fit oracle paths, derived native scores/counts, checkpoint arrays and logs. Do not publish. Safe allowlist explicit. Reproduce with authorized T399 native replay state and original source training inputs: g++ -O3 -std=c++17 test.cpp -o test && ./test; node prepare-oracle.mjs; g++ -O3 -std=c++17 -ffp-contract=off aux.cpp -o aux; bash train.sh; node certify.mjs. No T401 raw/review files accessed from this experiment. T401 assigned blind-context review was separate.
