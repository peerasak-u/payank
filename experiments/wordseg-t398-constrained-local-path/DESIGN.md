# T398 frozen design only — constrained local expected path utility

No implementation, fit, or score access in this design task. Use matched T393 source-only reconstruction of T342 rounded natural incumbent, not T393's rejected learned arc head. No new training data, features, dictionary, graph arcs, width, capacity, threshold search, official/retired/independent held data or score traces. T393 aggregate suggests legal alternatives exist but learned edits trade false cuts for missed cuts and lose short recall. New hypothesis: explicitly constrain this tradeoff during expected complete-path utility optimization, not during post-hoc threshold tuning.

## Frozen legal problem and pre-score exact fast implementation

Use original incumbent sparse weights, threshold -.3, grammar, mixed-script and abbreviation postprocess. Exact existing T315 graph from T393: one optional interior node per baseline span if signed margin >=-1.2; skip at most one weak baseline cut, nonbaseline span <=24 UTF16, max four incoming/outgoing arcs; always preserve original path. Whole rows with dot/ฯ bypass unchanged. No literal word identity or new features.

Partition baseline arcs in each eligible Thai run into deterministic disjoint 3-arc windows from left to right, final window 1–2. Fixed endpoints are anchors; restrict to existing T315 arcs wholly inside each window. Up to five internal graph nodes, <=32 legal complete paths, baseline present. Disjoint windows remove duplicate expected span accounting from overlapping T393 ranking windows. If restricted graph loses oracle reach, stop; never widen.

Fresh 64-param independent-span residual using exact T393 8-dimensional directional descriptor definitions/normalizations, arithmetic means over unique arcs of fit-only graph. f_theta(A)=.5*tanh(2*(left(A)-meanL)^T theta(right(A)-meanR)). At each internal junction add .5[f_theta(A)+f_theta(B)] so the exact path score is additive per independent arc, half for a word bordering full run start/end, full for internal words (NOT window endpoints). Outside-window arcs fixed, their contributions cancel. E_theta(P) = original signed unary margins at mutable chosen cuts + summed bounded arc scores. Deterministic inference chooses max E legal path, exact native wins energy ties; otherwise lexicographically earliest cut offsets. No learned or calibrated edit threshold. At theta=0 native is exact. Deterministic native fallback is explicitly feasible outside the softmax family: zero-weight softmax is not the deterministic baseline.

Mandatory pre-score exact implementation optimization (not accuracy tuning):
- Compute native path once; skip windows without possible optional/weak cut alternatives before constructing descriptors or graph state. Verify exact path-set and output parity against straightforward restricted T315 graph on training-only/synthetic text.
- Indexed endpoints/prefix counts (no repeated baseline lookups), cache directional descriptors and one score per arc only in nontrivial windows, nonbaseline scans <=24, unrestricted baseline arcs disjoint. First-order local DAG Viterbi, max four outgoing arcs per node, no second-order pairs or 32-path enumeration at inference. Additive arc scores guarantee exact exhaustive max equivalence. Synthetic exhaustive DP/gradient legality tests seed39800 incl threshold ties, EGC/Thai-safe cuts, zero head and dot bypass.
- BEFORE fitting, integrate representative nonzero theta into actual package (diagonal +.125, off-diagonal -.03125; means from inner fit graph). Benchmark the exact optimized runtime path on training-only source-calibration texts, no accuracy scores. For each policy/fold choose 100 deterministic rows by ascending SHA256('T398-speed:'+root+':'+row index), use 4 warmups, 15 alternating base/candidate pairs, median paired ratio. If any exceeds 1.25x, total >100,000B, or incremental >5,000B, stop before fit. Synthetic nonzero speed is feasibility only, not evidence of trained speed. Final trained package must independently remeasure same procedure before any held score. If fails, stop, no post-score optimization/rerun. No size/latency extrapolation.

## Data and exact expected path objective

Reuse verified T393 source-only reconstruction verbatim: T378 root hash half within original source fold; original T278 b18 teacher ep2 seed6101 crossfit, .8S+.2sigmoid((z+.3)/2); T277 class-normalized long weights, exact vetted T341 natural suffix and T338 source-prior weighting, fixed b20 student ep4 seeds6101 and7103, actual T342 nearest-code rounded equal-seed model. For each outer k, source-only models from nonouter folds score only the other nonouter source fold. All 9 pools required (3 outer × 6101,7103,actual rounded). If matched checkpoints/formula parity unavailable, stop, never substitute.

Strict zero-mask original own-source rows only. Within each calibration pool split by root hash SHA256('T398-cert:'+String(root))[0] mod 5 == 0 certificate roots (~20%); other roots fit. Every root and all its windows stay together. No head/mean/gradient estimation on certificate, no outer score until all gates. Fit-only restricted graph oracle gate: exact additive U=2TP−.90pred objective, for EACH of 9 pools actual oracle Word gain >=.30pp and OOV >=1.5pp, recover >=10% currently internally split >=7 Thai raw-substring-OOV (same T393 source-model original training fold proxy) and >=5% missed gold boundaries, >=20 independent roots of each. If any fails stop; oracle potential is not learned accuracy.

Enumerate every legal path P in nontrivial fit windows (<=32), including P0 native. Conditional distribution p_theta(P)=softmax(E_theta(P)), fixed temperature 1, subtract max for stability. Not just two positive/harmful comparisons. For each P store exact changes relative to deterministic native P0:
- dU = 2*dTP − .90*dPred, exact nonwhite spans.
- dO = exact hit count change for wholly Thai >=7 raw-substring-OOV.
- dS = exact hit count change for nonwhite gold words 1–3 UTF16.
- dJ = missed gold token boundary count increase within window (harmful positive).
Unchanged parts, fixed anchors, and gold spans crossing anchor (invariant) cancel. Score full reconstructed text in oracle/certification to confirm. Disjoint windows prevent duplicate accounting.

For q in dU,dO,dS,dJ use expectation sum_P p(P)*q(P). Aggregate count sums across fit windows only, with fixed denominators including native passthrough rows:
W=100 sum(E[dU])/(nativePred+goldSpanCount);
O=100 sum(E[dO])/goldOOVCount;
S=100 sum(E[dS])/goldShortCount;
J=100 sum(E[dJ])/goldInternalBoundaryCount.
All denominators positive required. W is fixed F1-linearized utility, not literal F1; O/S/J exact expected count-rate changes vs deterministic native. Root disjointness in certificate and bootstrap, micro count objective as stated. No denominator or weighting changes after scores.

Reward R(theta)=W + .10*O − .01||theta||². Prospective constraint g=(W,O,S,-J)>=0: broad/OOV/short nonloss and missed-cut nonincrease in expectation. Native fallback point mass P0 has all changes exactly zero and is always feasible. Softmax theta=0 need not be feasible. No alpha or extra gate params; if trained policy fails, native fallback, not an improved score.

## Explicit primal/dual optimizer, same-objective comparator

Both constrained and unconstrained fresh theta=0, identical 64 params, means/path sets/fit groups, R, seeds, numeric precision, update count and optimizer. Float64 stable softmax, analytic expectation derivative sum p(q-E[q])*dE/dtheta. Finite difference check all64 parameters on deterministic fit-only subset seed39801, max abs error <1e-6. Bounds [-2,2]. No mini-batch randomization or hyperparameter search.

Constrained augmented Lagrangian maximization:
L(theta,lambda)=R(theta)+sum lambda_i*g_i(theta) − (rho/2)*sum min(0,g_i(theta))².
rho=10, theta=0/lambda=0. Exactly 8 stages ×25 full-batch projected Adam ascent steps (200), lr=.01, beta1=.9 beta2=.999 eps1e-8, standard bias correction, retain Adam state across stages, project theta [-2,2] each step. After each stage update lambda_i=clip(lambda_i−rho*g_i(theta),0,50), fixed during next stage. Aggregate R/g/lambda logs only; abort nonfinite/invalid path. No intermediate checkpoint selection. Only final theta200 eligible, cast float32. Matched unconstrained uses same 200 Adam updates, identical R, lambda=0 and rho=0, no constraints. This is not prior T393 learned ranking head; compare explicit constrained objective vs SAME unconstrained objective plus native.

Before any held scoring, ALL 9 pools must pass:
1. Final float32 parameter expected constraints g>=−1e-6 pp on fit (numerical tolerance only).
2. Certificate roots held out of head/means, deterministic decoder; at least 100 OOV, 1,000 short spans, >=20 roots with changed output. Constrained vs native actual micro Word >=+.02pp, OOV >=+.10pp, actual short point nonloss and missed-cut count nonincrease. At least one changed tokenization, full text exact legality/parity. Also report matched unconstrained certificate, no selection/reranking based on either. Any policy/fold failure => whole T398 native fallback/no-op; no outer grouped score, no choosing unconstrained.
3. Actual compact trained constrained and unconstrained pack <=100,000B, incremental <=5,000B each; same warm serial100 predeclared source sample and actual trained package, 15 alternating pairs, median ratio <=1.25x all policy/fold. No post-score optimization. Reject/stop before outer if any fails.

## Frozen primary grouped diagnostic (only after every prior gate)

Original strict grouped 8,445 rows /7,513 roots, outer-excluded current incumbent, both seeds and actual rounded T342 policy; no official/retired/independent held, no tuning. Confirm exact T341/T342 counts/control bytes, actual native/dense/legal scores, optimized/reference path parity, packed/plain/direct token parity, deterministic native fallback and dot bypass, UTF16/whitespace/EGC/Thai legal cuts. Paired root bootstrap 10,000 resamples seed39802, same sampled roots across all arms, recompute micro Word/OOV/short/miss rate from aggregate counts each resample, 95% percentile intervals; report actual bytes/latency, cut FP/FN, support, per-fold deltas.

All success conditions:
- each seed Word and OOV positive vs native;
- rounded Word >=+.10pp, OOV >=+.50pp, both paired CI lower >0 vs native, positive rounded Word and OOV deltas in at least 2 of 3 folds;
- rounded short recall point >=0 delta, CI lower >=−.10pp; rounded miss count <=native, paired CI upper of missed-cut rate increase <=+.05pp. Both seeds short point nonloss and missed count nonincrease;
- constrained vs SAME unconstrained objective: at least one short recall improvement or missed-cut-rate reduction significant paired CI, neither worse pointwise; Word loss no worse than −.05pp and OOV loss no worse than −.10pp vs unconstrained. If unconstrained itself meets all native guard conditions and is strictly better in rounded Word and OOV, no demonstrated constraint benefit: reject, no replacing candidate posthoc.
- actual package and latency budgets, every parity check pass.
Failure => unchanged native, no transfer, no threshold/feature/weight changes, no official. Passing repeated grouped diagnostic is still not release evidence: separately freeze natural independent validation with root before transfer/official request.

Interpretation: Explicit short/missed protection during the full locally normalized competing-path utility optimization, rather than T393's balanced positive/harmful binary preference. Test whether fixed structural evidence finds a Pareto-improving direction; no-op is a useful negative answer, not success. No prediction of accuracy/speed/size.
