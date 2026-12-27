# Fresh 400-record evaluation (round 5)

**No scorer changes.** Payank round 4 (`75525632bcb53955eff0693114f08325de31b3e5`)
and round 3 (`3e326ef4f9c2eaebedc11bd4e793e293f18422d5`) were frozen before
creating or selecting new references. The following results must not be used
as an independent test set if used to tune a subsequent version.

## Bias controls and coverage

- 200 original synthetic delivery/e-commerce messages across ten equally
  sized categories: receiving, navigation, changes, packing, payment/admin,
  scheduling, incidents, returns/exchanges, multi-line messages and buyer chat.
  No customer chats or real phone numbers; placeholders are used where needed.
  The new reference text was manually syllable-annotated and checked before
  any prediction. No exact normalized text overlap with the 727 earlier
  authored examples (including targeted vowels); no maximum character
  SequenceMatcher ratio of 0.85 or more against any old authored message.
  This is a same-author synthetic sample, not proof of real-world performance.
- 200 external news passages from the independently produced Nutcha dataset,
  as distributed in [PyThaiNLP/Han-solo](https://github.com/PyThaiNLP/Han-solo/tree/03cfd0155e9a2c90421bc1354976aa0cf313e05f/data_nutcha).
  The repository documents the source as Nutcha's thesis dataset and links
  the [original download](http://pioneer.chula.ac.th/~awirote/Data-Nutcha.zip).
  The author-provided Han-solo social test files could not be fetched from
  Zenodo (HTTP 403); this is news data, not social media.
  The deterministic SHA-256-ranked sample is drawn without inspecting
  predictions: 100 short passages (20–45 code points) and 100 long passages
  (46–110). Exclude tagged named entities, contact-like strings, unparsed
  markup, non-Thai-only and duplicate text, including the earlier 131-record
  proxy. Parse the source's carets as syllable boundaries and its space
  markers as spaces. Preserve annotation otherwise. The external
  text is not republished in this repository; line indices, source hashes
  and the reproducible sampling script are provided.
- Full-text exactly matched Thai-internal boundaries and boundary micro-F1
  are both reported. All non-Thai runs are preserved, but mixed-script
  boundaries do not enter the Thai metric. External labels can use a
  different orthographic-syllable convention; disagreements are measured,
  not silently reannotated to make Payank look better.
- Dataset selection and hashes were frozen before evaluating. No
  candidate selection, tuning, threshold changes or exclusions based on
  outputs.

The synthetic messages range from 26 to 95 UTF-16 units (median 35, 7,698
total). The news passages range from 20 to 110 (median 46, 10,632 total).
Both are deliberately harder and longer than the earlier toy/short
benchmark; do not directly compare exact-message rates without length and
domain context.

## Results

| Held-out set | N | R3 exact | R4 exact | R3 boundary F1 | R4 boundary F1 |
|---|---:|---:|---:|---:|---:|
| Synthetic shipping | 200 | 151 (75.5%) | 152 (76.0%) | 98.12% | 98.15% |
| External news | 200 | 121 (60.5%) | 121 (60.5%) | 96.53% | 96.58% |
| Combined (not a population estimate) | 400 | 272 (68.0%) | 273 (68.25%) | 97.21% | 97.25% |

All 400 inputs round-trip exactly, without rewriting offsets or text.
Previously exact messages regressed: 0. One shipping message is newly
exact (ญาติ), and three news passages gain one correct boundary each
without becoming fully exact. The round-4 silent-vowel change is a small,
positive improvement here, **not** the primary bottleneck.

### By category (R4)

| Category | Exact / 20 | Boundary F1 |
|---|---:|---:|
| Receiving | 17 | 98.12% |
| Navigation | 15 | 97.24% |
| Changes | 16 | 98.07% |
| Packing | 13 | 96.64% |
| Payment/admin | 17 | 98.96% |
| Scheduling | 18 | 99.23% |
| Incidents | 15 | 98.06% |
| Returns/exchanges | 17 | 99.24% |
| Multi-line messages | 11 | 98.48% |
| Buyer conversation | 13 | 97.10% |

News: short 73/100, F1 96.92%; long 48/100, F1 96.44%.
Synthetic recognized exact (also no unknown spans) is 150/200;
external recognized exact 121/200. Unknown spans occur in three synthetic
rows and two news rows, an improvement from four in the R3 news sample.

### Failure patterns

25/48 non-exact synthetic messages and 49/79 non-exact news passages
contain at least one predicted boundary shifted by one UTF-16 unit.
For synthetic messages, 22 are purely adjacent shifts, six have only
extra boundaries, and 17 have only missing boundaries. Remaining errors
are mixed. Representative synthetic failures:

- มี|ประ|ตู|กระ|จก → มีป|ระ|ตูก|ระ|จก
- ตี|กลับ → ตีก|ลับ
- ถุง|ข|นม → ถุ|งข|นม
- รอ|รถ → รอรถ
- หมาย|เหตุ → หมาย|เห|ตุ (silent vowel not yet solved universally)

A high boundary F1 can coexist with a lower exact-message rate: one
incorrect boundary invalidates an entire long message, and this matters to
downstream tagging. The largest next opportunity is coda/onset competition
and implicit-vowel boundaries, not more aggressive general merging.

### Label uncertainty / sensitivity

Keep the frozen result above unchanged. Post-run review found a clear
authored reference mistake in packing-15: เก|ลียว was annotated as two
syllables but เกลียว is one. Both versions produced เกลียว correctly.
With just this correction, the synthetic exact counts would be 152 → 153
of 200, without changing the comparative conclusion. Other potentially
ambiguous orthographic conventions (e.g. อุปกรณ์) are not re-scored.
There has been no second independent human review of the synthetic labels.

### Speed and footprint

No runtime code change, still 3,458 bytes gzip and all 24 existing tests
pass. Across 1,600 shipping timing samples per variant, interleaved on
Node v24 Linux, R3 median 0.100 ms / p95 0.250 ms vs R4 median 0.099 ms /
p95 0.285 ms. Shared-host timings are noisy; not a speed improvement claim.

## Reproduction

Build the two Payank revisions separately. Clone Han-solo at the pinned
revision in the manifest and the old proxy repository at revision
`426d2eb1eef6e0e7664f8a6b02ad814b7233c528`. The sampling script uses only
the two old proxy JSON files to prevent overlap, not to choose labels.
Reproduce the external references locally:

```sh
python bench/sample-round5.py /path/to/Han-solo/data_nutcha/data.txt \
  /path/to/old-proxy/examples/training_data.json \
  /path/to/old-proxy/examples/testing.json --output /tmp/round5-news.json
npm test
node bench/eval-round5.mjs /path/to/round3/dist/index.js /tmp/round5-news.json
```

Files: `bench/round5-shipping-200.json`, `bench/round5-news-manifest.json`,
`bench/sample-round5.py`, `bench/eval-round5.mjs`, and
`bench/results-round5-400.json`. External failure details contain only
line identifiers and boundary positions. Synthetic failure details retain
the actual and expected spans for inspection. No change to Jaana.
