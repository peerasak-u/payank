# Benchmark (23 December 2026)

Run on one Linux x86-64 AMD EPYC 9V74 cloud machine, Node v24.24.0.
Numbers are warm inference, not a promise about browsers or mobile devices.

| Corpus | Rows | Global exact boundary records | Global boundary F1 | Greedy exact | Greedy F1 |
|---|---:|---:|---:|---:|---:|
| Authored development/regression fixtures | 102 | 101 (99.0%) | 99.27% | 90 (88.2%) | 94.89% |
| External social-text examples | 131 | 97 (74.0%) | 93.18% | 81 (61.8%) | 90.53% |

The authored set is **not an independent holdout**: it was developed
alongside the grammar, with realistic shopper instructions, places, common
words and a handful of ambiguous spellings. The external set was evaluated
after those rules were set; no rule was adjusted based on its failures.
It consists of 114 + 17 annotated samples from the public
[saalimon/ThaiSyllableSegmenter](https://github.com/saalimon/ThaiSyllableSegmenter)
examples at commit `426d2eb1eef6e0e7664f8a6b02ad814b7233c528`, which that
project attributes to [Han-solo](https://github.com/PyThaiNLP/Han-solo).
It is a small independent *proxy* set, not the full original corpus or a
representative shipping-chat test. The primary Zenodo data download returned
HTTP 403; no primary-corpus claim is made. Source data is not copied into
Payank. See attribution below.

Boundary scoring compares positions between Thai spelling characters only;
it intentionally ignores non-Thai segmentation conventions. Exact means
every such boundary matches for the row, not word/semantic correctness.
For authored rows with documented alternate readings, use the closest
accepted segmentation. Both modes reconstructed all 233 input rows losslessly.
On the external set global precision is 89.98%, recall 96.61%; 54 extra
boundaries and 17 missed boundaries out of 502 reference boundaries.
Three emitted spans were explicitly unknown. Over-segmentation is the main
remaining error; a context-free grammar also misassigns some implicit vowels
(e.g. สกลนคร). The large gap between dev and independent scores is why the
99% figure must not be advertised as real-world accuracy.

## Latency and code size

| Warm workload | Median | p95 |
|---|---:|---:|
| Authored 102 short rows | 0.026 ms | 0.055 ms |
| External 131 short rows | 0.030 ms | 0.129 ms |
| 200 UTF-16 units (repeated shipping-like input) | 0.769 ms | 1.071 ms |
| 500 units | 1.137 ms | 1.599 ms |
| 2,000 units | 4.717 ms | 6.969 ms |

Timing repeats the rows 20 times after three warm-ups. Stress samples repeat
one constructed message; they measure cost, not accuracy. Runtime compiled
ESM: 9,324 bytes raw, 2,960 bytes gzip (concatenated JS, no metadata or source
maps). npm package dry-run: 5,169 bytes packed, including docs, declarations
and metadata as listed by npm. Zero runtime dependencies.

The legacy script has **no full-text segmentation API**, so claiming an old
syllable boundary F1 would be incorrect. As a separate microbenchmark, call
the original single-spelling `analyze` and new `analyzeSyllable` on 207 unique
authored spans. Legacy accepts 203, new 207, mean 2.032 ms vs 0.006 ms for
that one pass. Accepting a spelling is not proof that all fields are correct;
methods return different data and this is not a controlled cold-start
comparison. Legacy website and its prosody helpers remain untouched.

## Reproduce

```sh
npm ci
npm test
npm run bench
# Optional independent evaluation, not vendored. Use the pinned public repo:
git clone https://github.com/saalimon/ThaiSyllableSegmenter.git /tmp/payank-external
git -C /tmp/payank-external checkout 426d2eb1eef6e0e7664f8a6b02ad814b7233c528
npm run bench -- /tmp/payank-external/examples/training_data.json \
  /tmp/payank-external/examples/testing.json
npm pack --dry-run
```

The script outputs JSON metrics and aggregate timings. It accepts JSON files
of `{text, syllables: string[]}` records and counts inconsistent source text
as skipped. The original external samples remain in the cloned source.

Attribution: Wannaphong Phatthiyaphaibun (2023), *Han-solo: Thai syllable
segmenter (1.0)*, Zenodo, [DOI 10.5281/zenodo.8196608](https://doi.org/10.5281/zenodo.8196608)
(dataset CC BY 4.0 per project documentation); example conversion by
[saalimon](https://github.com/saalimon/ThaiSyllableSegmenter).

Next evaluation: freeze a new realistic shipping-note corpus written
independently of development, and ablate Payank features in Jaana's existing
tagger, measuring coverage, field-level and note F1, compressed size and
p95. No change to Jaana has been made.
