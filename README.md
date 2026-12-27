# Payank · พยางค์

A tiny, grammar-first Thai **orthographic syllable** segmenter and spelling
analyzer. The original 2015 browser demo analyzed individual spellings for
vowels, consonants and Thai verse; this branch preserves it unchanged and
adds a typed, standalone implementation derived from the same vowel-centered
idea.

Not a word tokenizer or pronunciation engine. Identical written text can
have multiple valid readings (e.g. ตา|กลม and ตาก|ลม). Spelling alone cannot
always distinguish them. Payank generates plausible syllables from spelling
rules, then chooses a globally scored segmentation. It does not pretend
that the score is semantic confidence.

## Use (development)

```sh
npm ci
npm test
npm run bench
```

```ts
import { tokenize, segment, analyzeSyllable, syllableBoundaries } from "./dist/index.js";

tokenize("ประชาชน");          // ["ประ", "ชา", "ชน"]
tokenize("ฝากไว้หน้าบ้าน");    // ["ฝาก", "ไว้", "หน้า", "บ้าน"]
segment("📦 ส่ง 12/34");       // lossless spans with UTF-16 offsets
analyzeSyllable("เก็บ");       // onset ก, vowel เอะ-ปิด, coda บ; spelling data
syllableBoundaries("ฝากไว้");   // [3, 6] — useful for character-level models
```

- No runtime dependency, full word dictionary, remote request or DOM.
- Optional tiny learned spelling prior (64 entries, enabled by default).
  `tokenize(text, { lexicon: false })` restores the rule-only decoder.
- 96 learned adjacent-spelling priors; `{ context: false }` restores the
  unigram-only decoder while keeping the spelling prior.
- The compiled ES modules work in Node and can be imported by a browser or
  bundled into an edge runtime. Development needs TypeScript only.
- Unknown Thai spellings and other text stay visible; joining tokens
  reproduces the input exactly. Input is never normalized or modified.
- The library is not published to npm by this migration.
  Install from GitHub with npm install github:peerasak-u/payank#main,
  or build from a local checkout; the prepare script compiles TypeScript. The historic
  `index.html` and `js/wordy.js` still work as before; the old verse/global
  APIs have deliberately not been silently replaced.

## Method and intended scope

- [Specification and design decisions](docs/DESIGN.md)
- [Measured benchmark and reproduction](docs/BENCHMARK.md)

Start with common Thai writing and real delivery messages; don't enlarge the
rules just to handle invented adversarial spelling. Evaluate downstream
features against Jaana separately: a good syllable benchmark does not prove
the address or note parser will improve.

### Optional span-length preference

`tokenize(text, { spanPenalty: 6.5 })` is the default global scoring.
A smaller penalty favors extra plausible syllable boundaries; a larger one
favors fewer. This is a score tradeoff, not a maximum word length, and not a
monotonic guarantee for individual spans. Valid range 0–24; the local
`strategy: "greedy"` ablation is unaffected by this preference.

See [the tuning evaluation](docs/TUNING-2026-12-27.md) for measured gains and residual errors.

A further [300-message shipping-chat benchmark](docs/SHIPPING-BENCHMARK-2026-12-27.md)
evaluates realistic synthetic notes and multi-line shipping messages,
including per-category results and all boundary errors, without tuning
the scorer on these data.

The [third structural calibration round](docs/TUNING-ROUND3-2026-12-27.md)
now selects a 6.5 default penalty and tiny grammar-score adjustments
using development-only search with regression constraints. Two further
synthetic evaluation sets and the external proxy are measured separately.

The [silent trailing vowel experiment](docs/SILENT-VOWEL-2026-12-27.md)
adds a competing grammar candidate for spellings such as ภูมิ and ญาติ,
without a dictionary. The conservative scorer preserves ordinary two-syllable
contrasts, but does not resolve every loanword or compound pronunciation.

A [fresh 400-record evaluation](docs/EXPANDED-HOLDOUT-2026-12-27.md)
measures the frozen scorer on 200 newly authored delivery/e-commerce
messages and 200 deterministically sampled independent news passages.
The results expose remaining coda/onset boundary errors; no scoring
changes were made on this holdout.

[Round 6 boundary tuning](docs/BOUNDARY-TUNING-2026-12-27.md) adds five
small local structural score adjustments to the global decoder. The fresh
shipping holdout improves 63 → 77/100 exact, with a small general-news
trade-off. The grammar and runtime dependency count are unchanged.

[Round 7 lexical calibration](docs/LEXICON-2026-12-27.md) keeps grammar
as the candidate generator and adds a 64-entry soft spelling prior. It
compares eight sizes on development data, protects 71 core cases, and
reports two fresh shipping sets and independent news subsets. No word
dictionary or language model is required.

[Round 8 contextual calibration](docs/CONTEXT-2026-12-27.md) preserves the
first-order spelling priors and learns 96 adjacent-spelling weights. This
fixes the ambiguous สามารถ example without breaking รอรถ. Three ablations
are available: default, `context: false` (unigram-only), and `lexicon: false`
(grammar only). The package is intended as an auxiliary feature for Jaana,
not a full word segmentation or pronunciation engine.
