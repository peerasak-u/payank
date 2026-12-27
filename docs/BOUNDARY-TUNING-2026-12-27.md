# Round 6: local boundary scoring

## Diagnosis

R5's 400-record evaluation identified prevalent coda/onset competition.
Using the actual compiled R4 candidate generator on the 200 R5 shipping
messages, 190/200 reference paths are fully recognized and 192/200 are
reachable including the unknown fallback. Of 48 boundary-exact misses,
40 already have a fully recognized reference path and eight lack one
(including the previously noted เกลียว reference error). These are oracle
reachability counts, not a prediction of attainable accuracy.

A uniform per-span cost cannot distinguish competing paths with equal
span counts. The experiment therefore keeps the R4 grammar, span penalty
6.5, and original UTF-16 behavior intact, and adds context-sensitive
scoring solely to global decoding. Greedy remains the unchanged ablation.

## Search and implementation

The final search evaluated 15,256 distinct integer half-point vectors
over 19 structural features, following an earlier 8,702-vector exploratory
search over 14 features (counts overlap across rounds; do not sum them).
Each candidate graph is cached and rescored in the benchmark, not in the
runtime. Grid/seed, objective, and shortlisted results are in
`bench/search-boundary.mjs` and `bench/results-round6-search.json`.
The objective weights historical 636 messages (35%), previous shipping
200 (50%), and previous news 200 (15%), with core regressions, historic
loss and feature-complexity penalties. All 60 core examples remain exact.
These previously observed sets are now **development** data.

The selected five nonzero half-point features are:

- +0.5 on explicit vowel frames with legal paired onsets;
- -1 for a rare consonant written as the coda of a closed implicit-vowel
  span (orthographic frequency prior, not a prohibition);
- -1 for an uncommon onset of a closed implicit-vowel span;
- +0.5 for ordinary single codas before two unpaired following consonants;
- -1 if a single coda consumes the first letter of a legal paired onset
  followed by an explicit vowel mark.

All other features are zero. This is an onset/coda boundary preference,
not a list of words; no model, dictionary, dependency, new grammar edges,
modification of text or normalization is used. We verified the actual
compiled runtime reproduces the selected development metrics.

## Examples

| Input | Before | After |
|---|---|---|
| มีประตูกระจก | มีป\|ระ\|ตูก\|ระ\|จก | มี\|ประ\|ตู\|กระ\|จก |
| ตีกลับ | ตีก\|ลับ | ตี\|กลับ |
| มีกลิ่น | มีก\|ลิ่น | มี\|กลิ่น |
| ถุงขนม | ถุ\|งข\|นม | ถุง\|ข\|นม |
| ข้างห้องสมุด | ข้าง\|ห้อ\|งส\|มุด | ข้าง\|ห้อง\|ส\|มุด |
| ถ้าไม่อยู่ฝากร้าน | ถ้า\|ไม่\|อยู่\|ฝาก\|ร้าน | unchanged |
| อุณหภูมิลดฮวบ | อุณ\|ห\|ภูมิ\|ลด\|ฮวบ | unchanged |
| รอรถ | รอรถ | still wrong |

## Results

Before: `ec1196ca8d989c9085db9e62ffa4b9986a14c68e` (R4 runtime plus
R5 evaluation). After: new scorer.

The fresh holdout consists of 100 new manually annotated synthetic shipping
messages in five categories (20 each) and 100 unused news passages
(50 short, 50 long) from the same pinned Nutcha corpus in
[PyThaiNLP/Han-solo](https://github.com/PyThaiNLP/Han-solo/tree/03cfd0155e9a2c90421bc1354976aa0cf313e05f/data_nutcha).
The shipping messages are particularly sensitive to boundary errors and
include counterexamples, mixed chat, packing/payment and multiline notes.
There are no exact normalized duplicates from the earlier authored rows.
The news sampler excludes the R5 line IDs and normalized text, older example
proxy, named entities, and contact-like strings. No news text is committed.
Both new sets were frozen before the search and opened for scoring only
after the winner was chosen; see hashes in the result JSON. No post-holdout
tuning or label correction was performed. The synthetic items were authored
by the same assistant and are not a lexically disjoint or audited corpus.

| Set | N | R4 exact | New exact | R4 boundary F1 | New boundary F1 | Fixed / regressed |
|---|---:|---:|---:|---:|---:|---:|
| Historical development | 636 | 599 | 605 | 99.16% | 99.42% | 11 / 5 |
| R5 shipping (development) | 200 | 152 | 167 | 98.15% | 98.82% | 16 / 1 |
| R5 news (development) | 200 | 121 | 121 | 96.58% | 96.82% | 5 / 5 |
| **Fresh shipping holdout** | 100 | **63** | **77** | 96.32% | **97.92%** | 16 / 2 |
| **Fresh news holdout** | 100 | 61 | 60 | 96.53% | 96.46% | 2 / 3 |
| Historical external proxy (not searched) | 131 | 106 | 105 | 95.91% | 95.91% | 0 / 1 |

Fresh shipping recognized-exact 62 → 76; all 200 new inputs are lossless.
Fresh shipping categories: competition 9 → 15, implicit pairs 11 → 13,
operations 17 → 18, mixed chat 15 → 18, multiline 11 → 13 (each out of 20).

The change is worthwhile for the intended shipping domain, but not an
unqualified general-language improvement. Specific regressions include
ดู|นก → ดูน|ก and ถ่าย|รูป|ระ|วัง → ถ่าย|รู|ประ|วัง in fresh shipping,
and อุ|ดร|ธา|นี → อุด|ร|ธา|นี in older place references. Exact news
passages also fall by one. These are retained rather than tuned on the
holdout. The remaining ambiguity cannot be resolved reliably by simply
raising or lowering one score; dictionary-free spelling can allow both
readings.

25 tests pass. Compiled combined JS gzip is 3,458 → 3,844 bytes (+386 B).
Interleaved 500 UTF-16 unit stress timing (200 samples each on Node 24 Linux):
median 1.528 → 1.543 ms, p95 2.487 → 2.464 ms. Shared-host measurements
do not establish a speed gain, but the measured overhead is small.
No Jaana integration.

## Reproduction

Build R4/R5 baseline and new code separately. Use the same pinned Nutcha
and example proxy source paths described in R5 documentation. Recreate
R5 references locally (do not overwrite the pinned manifest) and create
the new holdout:

```sh
python bench/sample-round5.py /path/to/nutcha/data.txt \
  /path/to/proxy/examples/training_data.json \
  /path/to/proxy/examples/testing.json --output /tmp/r5-news.json \
  --manifest /tmp/r5-reproduced-manifest.json
python bench/sample-round6.py /path/to/nutcha/data.txt \
  /path/to/proxy/examples/training_data.json \
  /path/to/proxy/examples/testing.json --output /tmp/r6-news.json
npm test
node bench/search-boundary.mjs /path/to/baseline/dist/phonology.js \
  /tmp/r5-news.json /tmp/r6-search.json
node bench/eval-round6.mjs /path/to/baseline/dist/index.js \
  /tmp/r5-news.json /tmp/r6-news.json \
  /path/to/proxy/examples/training_data.json /path/to/proxy/examples/testing.json
```

See `bench/results-round6.json` for all before/after metrics and changed
outputs. For external news and proxy, only scores, line IDs and error
counts are recorded. Once a future round uses the new holdout as
development input, it must no longer be described as independent.
