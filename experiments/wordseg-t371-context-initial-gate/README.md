# T371 — prospective tiny contextual initial gate design (NOT FIT)

Prior gate coverage gap motivates learning context from separately authored and independently reviewed T370 matched positive/negative families. Fixed exact T358 candidate syntax, only gate merges; never split existing token or introduce cuts. No literal abbreviation identities. 1024 hashed binary active features: group count/width, abstract order/repetition, bounded outside-candidate left/right character ngrams and abstract adjacent categories. Training weights balanced 50/50 positive/negative, synthetic positives and old positives each half positive mass, equal weight by contrast family and original source root within domains; old strict outer training complement only. Fixed grouped T370 hash split paired to existing outer fold, group disjoint. One ridge logistic L-BFGS-B fit per fold, lambda .02, quantize int8 nearest, scale and bias Float32, fixed deployment logit >= ln9. See prereg.json for prior support gates and exact qualitative/strict grouped gates. No tuning using any previous eval cases.

Runtime feasibility: exact prospective native wrapper derived from frozen T342 runtime, new source Brotli6428B vs5156B (+1272B); int8 table1024B+8 config, estimated total +2304B. Native JS source syntax check passed, fresh fabricated shape smoke verifies identity-invariance under same-shape internal consonant substitution, threshold off/on behavior, exact merge endpoints/no split. No fitting, no actual trained artifact, no speed claim or holdout scoring. Files: prereg.json, features.mjs, gate.mjs, fit.py (pure optimizer), feasibility.mjs, feasibility-aggregate.json, runtime-template.mjs. No held data examined. Await independently accepted T370 consensus before any fit; if negative support or family count inadequate, stop rather than sweep. Even success on synthetic held families requires separate prospective independent QA.

## Fixed training and results (synthetic gate FAIL)

Consensus accepted 49 complete paired families (98 rows, 49 positive/49 negative; authors A29/B20). Fixed group hash folds held 15/23/11 pairs, trained 34/26/38 pairs; old train-only complement positive counts186/203/201, old root counts174/193/185. All prespecified minimum gates pass. Fitted exactly one fixed optimizer per fold with frozen features, weights, lambda .02, int8 quantization and probability .90. No alternative threshold/fit.

| Held fold | Positives | Base true | T358 true | Gate true | Negatives | Base false whole | T358 false whole | Gate false whole |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
|0|15|14|15|14|15|11|15|11|
|1|23|18|23|20|23|15|23|15|
|2|11|9|11|11|11|7|11|7|
|Total|49|41|49|45|49|33|49|33|

Gate added 4/8 potential positive merges (50% retention, minimum70% fails); no added false merges (avoided all 16 T358-introduced negative whole merges). Confidence ≥.90 on 14/49 true, 0/49 false; base false merges deliberately not split, so overall negative specificity remains 16/49 (~32.7%). Positive exact recall 83.67%→91.84%, T358100%. This safety gain relative to unguarded T358 does not meet predeclared recovery threshold, reject. No original held broad scoring, no full transfer, no independent/official validation or threshold tuning.

Actual integrated private fold packages62,465–63,074B (+2,304B, 1,032 coefficient/config asset). Exact gate asset, wrapper/packed/plain, roundtrip, no new cuts, EGC, whitespace checks 198 rows (same 98 synthetic diagnostic texts +100 raw own train-complement texts, not new held scoring); warm CPU100 train-complement sample 12.594→12.600ms ratio1.00046, noisy shared CPU. Package feasibility is independent of acceptance; archive private for reproducibility only.

Reproduce node prepare.mjs; OPENBLAS_NUM_THREADS=1 python train.py; node synthetic-score.mjs; node package-private.mjs; node runtime-check.mjs. Private fold weights and package archives; code and aggregate outputs only shareable. No row text, IDs, features or gold published.
