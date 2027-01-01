# T183: sparse quantization exceptions (train diagnostics only)
Matched T176 2-bit and 3-bit models with the same seed, penalty, epoch and training targets. Source data was limited to T170's own 375,138-row train feature matrix (SHA-256 verified), frozen T176 matched models, and original runtime source from T131. No held or official data opened. Pre-registered selection by frequency × squared weight difference, fixed exception budgets; no row/token tables. First 90% of matrix rows by deterministic modulo-10 selected exceptions and fit an intercept; other 10% used for diagnostics only. Underlying model training already included those rows, so scores are resubstitution-like boundary metrics and NOT validation or word F1.

| Exceptions | Mean exact bytes | Diagnostic boundary F1 | Teacher-margin RMSE | Fits 60,219 B |
|---|---:|---:|---:|---:|
| matched 2-bit, unchanged |38,835|98.4371%|0.9392|8/8|
| matched 3-bit full |52,084|98.6805%|0|8/8|
|0, intercept calibrated|38,923|98.1318%|0.8862|8/8|
|512|39,940|98.4379%|0.6492|8/8|
|2048|42,777|98.4227%|0.6017|8/8|
|8192|52,180|98.4840%|0.4946|8/8|
|16384|61,530|98.5927%|0.4048|4/8|

512 exceptions explain roughly 31% of baseline teacher-margin RMSE, at ~1.1 KB overhead, but essentially no boundary F1 gain versus unchanged 2-bit. 8192 adds only +0.047 pp relative to unchanged 2-bit and reaches the full 3-bit size without reaching its accuracy. 16384 over cap for half the configurations. Intercept calibration alone worsens boundary F1, and we retain this preregistered control rather than retrospectively reranking. The sparse exceptions are useful for numerical approximation, but this result does not justify replacing the uniform 3-bit model or opening independent reserves.

Package format: base 4-symbol rANS plus sorted feature-coordinate exceptions encoded as delta-varint combining index gap and 3-bit target code, one-time exact expansion to dense int8. Input is a numerical hashed feature coordinate, not a word or dictionary entry. Runtime code and learned abbreviation assets retained in compressed production-like package. Loaded weight table RAM is 262,144 bytes. Exact decoded weights verified by SHA-256 for all 40 candidate packages; 400 direct-versus-packaged token and boundary checks on independently written smoke fixtures passed with source reconstruction. All arms and package sizes recorded in aggregate.json; summary-aggregate.json aggregates them. No push, no promotion.
