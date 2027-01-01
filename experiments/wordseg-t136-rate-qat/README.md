# T136: rate-aware genuine QAT

The question is whether continued learning can produce a better segmentation model at a constant stored package size, instead of relying on early stopping.

Same pinned T131 v13 own-training matrix (324,916 joint-trusted positions, 43 columns including hard-S/long label; actual forward uses first 31 features), baseline seed 6101, codebook [-127,-32,0,33], b18, scalar scale, AdaGrad STE, zero initialization and hard-S target. Runtime architecture, codebook and static abbreviation handling are unchanged. Neither fit nor held labels enter training.

Two arms use an adaptive rate controller at every 16,384 updates and at epoch end. The controller uses only the prior train code histogram (Laplace-smoothed log-frequency relative to zero, lower bound .25), and searches a common lambda for cost-weighted nearest-code projection. The objective is squared latent distortion plus lambda times relative symbol cost. Every adjustment reprojects all 262,144 codes. Between adjustments every update is quantized forward and STE backward. Entropy estimates use the deployed static rANS 12-bit frequency allocation and measured 27,036 B nonweight overhead plus 21 B header; margin 24 B covers metadata/rounding. This is not a hard cap every minibatch: checkpoints are verified by actual exact rANS + conservative trim package size. A strict cap is imposed on package eligibility. Bisection is a heuristic, not optimal rate-distortion search; nonzero relative costs can collapse a rare symbol. Training forward uses same integer sum and fixed scale/bias as T131; numeric precision in C++ SGD is float, deployed score mapping verified independently with JS Float32 output.

Selection frozen on old + equally weighted T54..T109 fit cohorts only, same threshold grid. Epochs 1/2/4/8 baseline; 12/16 explicitly separate extra-compute arm. No held or official evaluation. All displayed percentages are fit only.

- T131 frozen baseline: 90.122598%, 60,219 B at epoch2.
- Best cap60: rate60-ep4, 90.324653%, 60,194 B, 1,299,664 updates. Gains +0.202055 pp at 25 fewer bytes. Epoch8 90.070282%; extra-compute epochs12/16 are worse (88.47709/88.68261%) because positive code disappears and bias shifts. Thus long unconstrained continuation is not reliably useful.
- Best cap67: rate67-ep12, 90.476652%, 67,701 B, 3,898,992 updates. Best ≤67,725 B in baseline epochs remains cap60 ep4; the larger-cap result requires more compute.
- All checkpoints fit their assigned cap. Exact restored weight SHA and prediction parity on fit; independent raw feature extractor/runtime weighted sum parity on v13 train. No new runtime dictionary or feature columns.

Reproduce: bash train.sh; python package.py; node evaluate.mjs; python pack.py; python trim.py; python finalize.py; node verify.mjs; node parity.mjs student; node parity.mjs packed. The matrix/own labels are private inputs; only source, aggregates and model packages are relevant outputs. Do not publish training/fit/held material. See freeze-config.json, frozen-fit.json and analysis-aggregate.json.
