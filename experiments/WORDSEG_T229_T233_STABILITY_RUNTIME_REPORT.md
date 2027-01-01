# WordSeg T229–T233: stability, capacity and exact runtime memory

T229–T232 are diagnostics, not new held/official benchmark scores. T233 is lossless runtime-only change; no model or threshold changed.

## T229: nested OOF neighboring-logit calibrator
Strict nested three-fold training-only diagnostic, 357,594 own positions and 28,077 trusted stretches, outer b20 models trained only on other groups; calibration training predictions are inner cross-fitted. Hard SHORT targets avoid indirect teacher leakage. Five-int8 coefficients, 288-byte standalone module. Pooled boundary F1 95.9035→95.9148 (+.0113 pp), interior-span F1 90.9315→90.9650 (+.0336), folds +.0453/+ .0891/−.0338 span points. 562 fewer false cuts, 498 more missed cuts. Pair-product coefficient quantized to zero all folds. Exact JS decisions and zero-calibration parity. Negligible, no deployment.

## T230 and T231: fixed final-epoch stochastic weight averaging
Exactly eight equally spaced latent/master+bias snapshots during final epoch; same training trajectory, original quantization projection, no extra training samples/steps. Matched controls reproduce archived checkpoint bytes.
| Model/seed | End checkpoint F1 | SWA F1 | End bytes | SWA bytes |
|---|---:|---:|---:|---:|
| T197 6101 | 91.97275 | 91.92764 | 88,607 | 83,484 |
| T197 7103 | 91.61437 | 91.62872 | 88,507 | 83,260 |
| T225 6101 | 92.02317 | 91.94608 | 88,785 | 83,474 |
| T225 7103 | 92.04283 | 91.88336 | 88,492 | 83,237 |
Historical Word F1 mean delta −.01538 pp original and −.11828 combined. Original OOV recall +1.0667/+1.8667 pp; combined +.2667/−1.0667. Consistent ~6% stored-size savings; no validated accuracy improvement, no promotion. Exact packed/plain/logit parity.

## T232: b21 dual-bank 3-bit plus fixed SWA
Same original training data and active feature split as T216; 3-bit precision rather than T216 4-level quantization, penalty .06, fixed final epoch averaging above.
| Seed | b21 final bytes | Final historical F1 | b21 SWA bytes | SWA historical F1 | SWA OOV recall (%) |
|---|---:|---:|---:|---:|---:|
| 6101 | 103,282 | 91.9831 | 96,724 | 92.0259 | 60.27 |
| 7103 | 103,387 | 91.9579 | 96,619 | 92.0401 | 61.07 |
Ordinary final packages fail cap; SWA packages pass. Exact rANS decode, packed/plain tokens 785 and 18,714 direct scores per arm. Both better historical fit than paired b20 SWA but OOV mixed. Pinned CPU3 same 100 texts: T197-6101 CPU median14.154ms, T232-SWA-6101 15.215ms (+7.5%), p95 .3519→.3551ms; replication7103 CPU13.139ms. 3,900 roundtrips passed. Dense table2,097,152 vs1,048,576 bytes. Two seeds frozen, deployment6101 fixed, no fresh held or promotion.

## T233: exact nibble-index runtime
Decode identical eight-symbol stored weights into two 4-bit codebook indices per byte rather than dense int8 weight values. Constant-time lookup, separate 8-byte codebook, no dense retention. Stored package 88,607→88,650 bytes (+43). Actual decoded weight table 1,048,576→524,296 bytes (indices+codebook). Node fresh lazy tokenize allocation growth 1,048,576→524,288 ArrayBuffer bytes. This is table memory, not total RSS. All 1,048,576 decoded weights identical, 785 historical texts exact token parity, 1,274 Thai runs, 29,027 Float32 logits including 18,714 finite scores identical.
Same 100 texts, pinned three cores, 4 warmups/9 interleaved rounds:
| CPU | Dense median CPU ms | Nibble median CPU ms | Dense p95 ms | Nibble p95 ms |
|---|---:|---:|---:|---:|
| 0 | 12.230 | 11.291 | .31905 | .29739 |
| 1 | 11.885 | 11.902 | .321107 | .300881 |
| 2 | 12.164 | 11.474 | .319412 | .306614 |
No material speed loss in these runs, sometimes faster. No universal performance claim. Exact runtime variant staged privately; no main, Pages, model weights or official score change.

Aggregate report only, no raw/gold/predictions/private IDs or hashes, binaries or third-party weights. Current verified compact challenger remains T212 80.60%; production unchanged.