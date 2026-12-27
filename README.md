# Payank · พยางค์

Tiny, offline Thai **orthographic syllable segmentation** for JavaScript and TypeScript.

Payank splits Thai text into written syllable spans using spelling rules and
a small learned scoring table. It preserves the original string and UTF-16
offsets, making it useful for text processing and character-level NLP models.

- **5.72 KB gzip** compiled ESM (all library modules concatenated)
- **0 runtime dependencies** — no full word dictionary, external model or network request
- **90/100 exact** on the latest synthetic delivery-message holdout
- **3.46 ms p95** on a warm 500-UTF-16-unit input in the reported Node benchmark

Payank is not a word tokenizer, phonetic transcription engine or semantic
classifier. Ambiguous spellings can have more than one valid reading, and
unfamiliar spellings may remain unresolved.

## Install

Requires Node.js 20+ for the package's build and Node usage. The compiled ESM
can also be bundled for browsers and edge runtimes.

```sh
npm install git+https://github.com/peerasak-u/payank.git#main
```

The GitHub install builds the package through its `prepare` script. Payank is
not published to the npm registry. To reproduce the evaluated Round 8 code
exactly, pin the merged commit:

```sh
npm install git+https://github.com/peerasak-u/payank.git#6aa459fcce4b79ed8002e7873fa3ef56da15053d
```

## Quick start

```ts
import { tokenize, segment, analyzeSyllable, syllableBoundaries } from "payank";

tokenize("ประชาชน");
// ["ประ", "ชา", "ชน"]

tokenize("สามารถวางไว้ที่หน้าประตูได้เลยจ้า");
// ["สา", "มารถ", "วาง", "ไว้", "ที่", "หน้า", "ประ", "ตู", "ได้", "เลย", "จ้า"]

tokenize("ฝากไว้หน้าบ้าน");
// ["ฝาก", "ไว้", "หน้า", "บ้าน"]

const input = "📦 ส่ง 12/34";
const spans = segment(input);
spans.map(s => s.text).join("") === input; // true

syllableBoundaries("ฝากไว้"); // [3, 6]
analyzeSyllable("เก็บ"); // spelling analysis: onset ก, vowel เอะ-ปิด, coda บ
```

## API

| Function | Result |
|---|---|
| `tokenize(text, options?)` | Array of strings, including non-Thai text |
| `segment(text, options?)` | Lossless spans with text, start/end UTF-16 offsets, kind and spelling analysis |
| `syllableBoundaries(text, options?)` | End offsets of recognized Thai syllables |
| `analyzeSyllable(text)` | Spelling analysis of a single candidate, or null |

Spans are classified as `syllable`, `unknown` or `other`. The input is never
normalized or rewritten. Non-Thai text, punctuation, emoji and digits remain
in the returned spans; unknown Thai spellings remain visible.

### Decoder options

| Option | Default | Purpose |
|---|---|---|
| `strategy` | `"global"` | Global path optimization; `"greedy"` is an evaluation baseline |
| `spanPenalty` | `6.5` | Cost per recognized syllable (0–24); larger generally favors fewer spans |
| `lexicon` | `true` | Enable the 64 learned spelling priors; false disables both learned tables |
| `context` | `true` | Enable 96 learned adjacent-spelling weights; false keeps the unigram prior |

```ts
tokenize("สามารถ", { lexicon: false }); // grammar-only scoring
tokenize("สามารถ", { context: false }); // unigram-only scoring (Round 7)
tokenize("ประชาชน", { spanPenalty: 6.5 });
```

The span penalty is a scoring preference, not a fixed syllable length or a
guarantee that any particular boundary changes monotonically. Greedy mode is
unaffected by this preference.

## How it works

1. Enumerate plausible written Thai syllables using consonants, vowels,
   codas, tone marks and spelling rules.
2. Score each candidate with structural rules and local boundary preferences.
3. Optionally add sparse learned unigram and adjacent-syllable weights.
4. Use dynamic programming to select the highest-scoring segmentation over
   the entire Thai run.

The learned tables rank grammar-valid candidates rather than introduce
exceptions that force particular words or boundaries. The contextual decoder
handles competing readings such as `สา|มารถ` and `รอ|รถ` without a full
dictionary. The approach is consistent with [NECTEC's 2006 research on
syllable-pattern induction](https://www.isca-archive.org/interspeech_2006/thangthai06_interspeech.pdf#page=3),
though Payank targets written spans, not text-to-phone transcription.

## Benchmarks

Latest evaluation: Round 8, 27 December 2026.

| Test set | Round 7 exact | Round 8 exact | Round 8 boundary F1 |
|---|---:|---:|---:|
| Guarded core (development) | 77/87 | 87/87 | 100% |
| Fresh synthetic shipping messages | 89/100 | 90/100 | 99.21% |
| Fresh external news sample | 132/200 | 134/200 | 97.32% |

| Resource | Round 8 |
|---|---:|
| Compiled ESM, gzip | 5,720 bytes |
| Warm median, 500 UTF-16 units | 1.408 ms |
| Warm p95, 500 UTF-16 units | 3.460 ms |
| Unit tests | 27 passed |
| Runtime dependencies | 0 |

Exact match requires every Thai spelling boundary to match an accepted
reference; boundary F1 measures individual boundary decisions. Shipping
examples are synthetic, not customer conversations. News records were
held out by source-line blocks, not by document. Timings are from Node
v24.24.0 on a cloud host with 200 warm, interleaved measurements, not a
guarantee for another device. See [the Round 8 report](docs/CONTEXT-2026-12-27.md)
for methodology, failures, data provenance and reproduction instructions.

## Downstream use

Payank provides syllable boundaries and short contextual features that can
be evaluated alongside existing character-level features. It does not
interpret delivery intent on its own. In [Jaana's Payank experiment](https://github.com/peerasak-u/jaana/issues/16),
the best matched first comparison reduced exact-note errors by 4.2%, below
the 20% adoption threshold. Jaana subsequently chose a separate opt-in
intent classifier ([PR #17](https://github.com/peerasak-u/jaana/pull/17)).
A strong segmentation score is not proof of improved downstream extraction.

## Develop and reproduce

```sh
git clone --branch main https://github.com/peerasak-u/payank.git
cd payank
npm ci
npm test
npm run bench
```

TypeScript is the only development dependency. See the
[design specification](docs/DESIGN.md) and [initial benchmark](docs/BENCHMARK.md).

### Evaluation history

- [Span-length tuning](docs/TUNING-2026-12-27.md)
- [300-message shipping benchmark](docs/SHIPPING-BENCHMARK-2026-12-27.md)
- [Round 3: structural calibration](docs/TUNING-ROUND3-2026-12-27.md)
- [Round 4: silent trailing vowels](docs/SILENT-VOWEL-2026-12-27.md)
- [Round 5: expanded shipping and news holdout](docs/EXPANDED-HOLDOUT-2026-12-27.md)
- [Round 6: local boundary scoring](docs/BOUNDARY-TUNING-2026-12-27.md)
- [Round 7: lexical calibration](docs/LEXICON-2026-12-27.md)
- [Round 8: contextual calibration](docs/CONTEXT-2026-12-27.md)

## History

The original 2015 Payank browser demo analyzed Thai spellings for vowels,
consonants and Thai verse. The modern library is a standalone typed
implementation derived from its vowel-centered idea. The historical
[gh-pages branch](https://github.com/peerasak-u/payank/tree/gh-pages) and
original browser/verse APIs are preserved separately.
