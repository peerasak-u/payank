# T140 — hard clean training positions reweighting
Controlled T131 v13 dropPairs 31-feature true 2bit QAT, b18 exact codebook, from-zero seed6101 8 epochs. Frozen T131 zeroBase ep2 (train-only prediction, same calibrated decision threshold) identifies stable positions agreeing between trusted S/L labels with signed logit margin ≤1.0. No new labels, source rows, duplicates, dictionary, or runtime changes. Of 324,916 trusted positions, 320,449 stable; 6,852 hard (2.11%), 1,066 positive and 5,786 negative, including 2,974 stable misclassified. Loss gradient gets normalized weight 1.5× for these positions, 1× elsewhere, normalization 0.98956576 to keep total mass exactly N. Unweighted loss diagnostics retained; same AdaGrad and regularizer. One normal and one reweighted arm, both trained from zero.

| Candidate | Fit objective | Trim+rANS bytes |
|---|---:|---:|
| T131 normal ep2 | 90.1226% | 60,219 |
| T136 rate60 ep4 | 90.3247% | 60,194 |
| T140 hard15 ep2 | 90.4239% | 60,453 (over cap by 234 B) |
| T140 hard15 ep1 (best strict cap treatment) | 89.4300% | 51,723 |
| T140 normal ep1 | 89.4849% | 51,707 |

Hard ep2 +0.3013 pp vs matched T131 and +0.0993 pp vs better T136, but not a strict size win. The control's all 5 checkpoint weights and scalar configs are byte-identical with T131. The treatment is promising, but cap remains binding; do not promote without independently validated exact compression and official evaluation. At epoch4 +0.1935 pp versus matched baseline, epoch8 −0.3164 pp. No held/official, no push. No speed measurements.

Reproduce: `python prepare.py && bash train.sh && python package.py && node evaluate.mjs && python pack.py && python trim.py && python finalize.py && python comparison.py && node verify.mjs && node parity.mjs student && node parity.mjs packed`.
Training matrix and hard mask private. Public-safe source, code, aggregate results only. Masks and raw training data must not be exported.
