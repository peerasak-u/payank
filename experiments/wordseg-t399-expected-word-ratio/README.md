# T399 — expected Word ratio full-batch QAT, reject certificate

Frozen design SHA-256 74f7661d3130d3ba40315b9a86880729e55b42d19ef43641e024e49694446f89 copied byte-for-byte. No new runtime operations, features, data or dictionary. Compare exact native T341/T342, same-row extra weighted BCE, BCE+.5 expected Word ratio, and same constrained ratio. No actual grouped outer, official, retired, independent evaluation, or change to main. Rejected at deterministic auxiliary certificate gates; no package/speed stage or retuning.

## Exact implementation and training

All six native T341 original ep0/1/2/4 checkpoint/config pairs (48 files) reproduced byte-for-byte with unchanged training arithmetic/RNG; ep4 latent, AdaGrad, bias state captured. All 324,916 trusted original positions replayed exact feature/label/order. Strict original no-mask, dot/ฯ-free auxiliary fit-root rows only; original T341 BCE replay including natural partial positions unchanged. All auxiliary gold spans accounted, including deterministic fixed hits and impossible spans (denominator retained). Fit positions about 113k–116k per fold. Root-hash auxiliary certificate excluded from all aux updates, base ep4 had originally seen these roots.

Independent Bernoulli exact span probability, no sqrt length normalization, global ratio of expectations. Synthetic finite-difference max error 1.81e−10, brute independent enumeration max 6.66e−16, ratio-of-expectations versus expected-ratio maximum observed difference .01104 on synthetic runs. Aggregate shared-hash STE surrogate tested both constraint signs. Original 31 features, b20 3-bit exact quantized forward each full-batch step, inherited latent/accum, aggregate gradient once per coefficient, immediate projection. All three arms same 32 full-batch steps, all same eligible rows, fixed objective and coefficients. Disabled ratio and disabled constrained arms bit-exact matched extra BCE at all stages for all six seed/folds; all zero-step files exact native. No post-hoc fit selection.

## Fit proxy versus actual deterministic certificate

All six constrained fit-proxy final short/miss constraints pass. Constrained expected Word ratio gains +8.721–9.537pp, expected short recall gains +3.195–5.370pp, expected missed-rate reduction 1.574–2.871pp. Same-row extra BCE expected ratio gains only +1.908–4.504pp. Three of six constrained and unconstrained final raw coefficients/configs are identical; other three saw transient constraint penalty/dual effects. All final lambda values zero. THESE ARE in-sample synthetic probability-ratio improvements, not actual deterministic Word F1.

Certificate roots were not used for auxiliary optimization, **but were seen by the native ep4 during original BCE**. Certificate OOV here is explicitly auxiliary-fit-root raw-substring novelty, not independent or native-model OOV. The actual grouped outer T342 OOV definition would be unchanged, but outer was not opened.

| Rounded certificate fold | Arm | Word F1 % | Auxiliary novelty recall % | short 1–3 recall % | missed cuts |
|---|---|---:|---:|---:|---:|
|0|native|96.8250|88.9313|99.1892|44|
|0|extra BCE|95.8269|85.8779|98.6036|66|
|0|ratio|95.6575|84.7328|98.3108|83|
|0|constrained|95.8038|84.7328|98.5135|73|
|1|native|96.7673|87.4016|99.0815|51|
|1|extra BCE|96.3465|89.5669|97.6030|125|
|1|ratio|96.2069|87.7953|97.8047|120|
|1|constrained|96.1793|87.9921|97.9615|113|
|2|native|96.4767|87.0056|98.9791|60|
|2|extra BCE|96.1048|84.7458|97.7411|132|
|2|ratio|95.4982|83.4275|97.0895|174|
|2|constrained|95.7665|83.2392|97.7411|137|

Rounded constrained certificate Word delta −1.0212/−.5880/−.7102pp; novelty delta −4.1985/+.5906/−3.7665pp; short −.6757/−1.1201/−1.2381pp; missed cuts +29/+62/+77. All six constituent seed/fold certificates also actual Word down, short down, missed up. Every pool meets support and changed-root requirements (not no-op); all nine fail deterministic gate. Native, same-row extra BCE and unconstrained comparisons retained in certificate-aggregate.json. Exact native rounded array/config parity, 1,006,488 native/direct quantized score checks and 37,440 certificate tokenization reconstruction checks. Raw model arrays not published.

Frozen protocol says stop on any certificate failure, so no packed size/latency claim from fitted candidates, no grouped outer score, no further threshold/weight adjustments, no choosing extra-BCE or unconstrained as replacement. The evidence shows this factorized expected proxy and fit-only constraints did not transfer to deterministic incremental safety. Large in-sample proxy gain cannot be treated as real Word F1 gain. All three extra-fit methods regress rounded Word in every certificate fold, suggesting additional fit on this already strong base also risks overfitting. Native unchanged.

Reproduce using authorized private T341 training ingredients: bash replay.sh; node extract-aux.mjs; python test-proxy.py; g++ -O3 -std=c++17 aux.cpp -o aux; bash train-aux.sh; node certify.mjs. Exact frozen design and implementation interpretation are preserved. Private archive contains latent/QAT arrays, aux positions/span indices and private aggregate trajectories; do not publish. Explicit safe allowlist only.
