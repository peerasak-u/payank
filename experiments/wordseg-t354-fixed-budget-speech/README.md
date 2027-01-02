# T354 — fixed natural-data budget speech replacement

T350 speech append was confounded by update count and data order. This prespecified experiment replaces exactly 9,626 existing T341 natural suffix positions (of 34,639) with T350 vetted speech. Random seed35401 selects positions within each hard S class (4030 cut, 5596 join); speech original order within class maps onto sorted target slots. All 3 folds share exact suffix and chosen slots. Old train prefix, all hard S/L surrogate labels, entire T341 soft target and weight vectors, counts/order/permutation seeds, unchanged slots, initialization, codebook, threshold −.3, rate and 4-epoch b20 QAT are identical; all 9,626 replacement rows differ. No additional auxiliary or tuning. Frozen T341 same seeds and T342 rounded new matched controls; fixed nearest-3-bit mean, ties same as T342. Only grouped own-v13 diagnostic, no official/T343/retired data. T347 guarded overlap against recovered corpus and known raw records; historical archived pseudo-lotusdis usage means speech-family novelty cannot be asserted. This is a current recovered-training-corpus comparison, not independent-source generalization or source novelty evidence.

| Mode | Control Word F1 % | Replacement % | Delta pp | paired cluster 95% CI | OOV delta pp |
|---|---:|---:|---:|---|---:|
|6101|89.54120|89.52433|−.01687|[−.13844,+.10678]|−.17798|
|7103|89.92101|89.87495|−.04606|[−.17720,+.08385]|−1.09331|
|rounded|89.74328|89.66232|−.08096|[−.20344,+.04285]|−1.29672|

Rounded OOV CI [−2.15441,−.43779] pp, strict 8,445 rows/7,513 roots, 10,000 fixed seed35401 bootstrap. Reject: both seeds and rounded soup show loss; failure of replacement as well as append suggests increased updates were not the sole issue. Actual replacement seed fold packages 74,532–75,179B; soup 59,393–60,025B. All 6 initial QAT checkpoint bin/config byte equality, all soup dense weights exact nearest-level check and all independent rANS arrays decode parity; each of 3 modes 329,189 direct legal scores and 10,698 packed/plain/direct token checks passed. No transfer.

Reproduction: python prepare.py; bash train.sh; python pack-seeds.py; python pack-soup.py; node score.mjs; python aggregate.py. Safe code/aggregates only README.md, prereg.json, prepare.py, prepare-aggregate.json, train.sh, pack-seeds.py, pack-soup.py, score.mjs, unpack8.mjs, aggregate.py, seed-pack-aggregate.json, pack-aggregate.json, parity-aggregate.json, result-aggregate.json. No checkpoints, source data, group-linked counts or packages released.
