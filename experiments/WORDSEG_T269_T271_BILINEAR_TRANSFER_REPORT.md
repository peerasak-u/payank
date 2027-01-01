# T269–T271: tiny low-rank cross-context residual

Prior T47 two additive hash banks, T204 literal pair crosses, T198 CNN and T229 neighboring-logit calibration are distinct from this fixed bilinear residual. Four 512×rank4 int4 tables using existing left/right rolling 2/3-character hash slots23–26; sum two vectors per side, residual clamp(dot/256, ±.75). No new word IDs or feature extraction, 8,192 learned int4 coefficients =4,096 stored bytes. Fixed residual training 3 epochs Adam .01 batch256 L2 .001 true quantized forward/STE, two initializations, no tuning.

## T270: strictly nested grouped hard-S feasibility
Exact T229 grouped nested bases and inner OOF, no target group or teacher leakage. 48 base checkpoint/config files replay byte-identical. All six residuals frozen before outer own-training group evaluation; no held/official data.
| Pooled own-training OOF metric | Zero residual | Init6101 | Init7103 |
|---|---:|---:|---:|
| Boundary F1 (%) | 95.90352 | 95.95742 | 95.98093 |
| Interior-span F1 (%) | 90.93145 | 91.03036 | 91.10922 |
| BCE | .056898 | .055578 | .055761 |
FP/FN 4838/2659→4282/3077 and4297/3022. Fold boundary deltas init6101 +.0846/−.0337/+.1107 pp; init7103 +.0578/+.0710/+.1031. Exact packed JS Float32 score and decision parity on all357,594 positions per arm. Six 4096-byte assets, standalone source598B; hypothetical packaged cap estimate not deployment. Kernel-only 32,768 positions2.268→2.959ms (~21ns added per position), not end-to-end. Modest pooled feasibility, one fold regresses.

## T271: one fixed hard-S→distilled transfer
Fit same residual config on pooled own hard-S cross-fitted base logits (357,594 positions, groups118,476/120,902/118,216; each row out of its base training group, archive hashes verified). No T250 teacher targets or in-sample logits in fitting. Freeze both learned residuals before historical development evaluation. Attach unchanged to full frozen T250 distilled backbone, fixed threshold; distribution transfer, not matched OOF or new held.
| Seed | T250 historical F1 | Transfer | OOV before→after | Actual packaged bytes |
|---|---:|---:|---:|---:|
| 6101 | 92.08847 | 91.66666 | 61.333→63.2 | 93,038 |
| 7103 | 91.86775 | 91.60168 | 60.8→58.933 | 92,739 |
Mean F1 −.34394 pp; mean OOV unchanged, false cuts decrease and missed cuts rise (258/151→231/185;243/171→212/205). +4,309 stored bytes (4,096 asset+213 compressed runtime). All original zero residual tokens785 and raw scores29,027 exact per seed; packed/plain tokens785, direct scores18,714, weight1,048,576/factor8192 unpack parity. Paired 100-text CPU timing in noisy shared cloud cannot support speedup claim due bundler/code differences. Reject transfer and stop this variant, no sweep. T270 modest feasibility remains separate.

No fresh held, official benchmark, or T226 access, no training on evaluation data, no promotion. Aggregate only, no raw texts/labels/predictions/private IDs/hashes/learned weights. Preserve T250 prospective freeze and verified T212 challenger, production unchanged.