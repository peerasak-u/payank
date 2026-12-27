# Shipping-chat benchmark: 300 synthetic Thai messages

This is a domain-oriented evaluation of Payank's written syllable boundaries,
not a real customer transcript collection, not word segmentation, and not a
measurement of Jaana's note intent, address or recipient accuracy.

## Dataset

- **270 new short messages** (18–40 UTF-16 units, median 27), 30 per category:
  contact, leave parcel, delivery time, landmarks, address format, carrier
  handling, payment, changes/multiple recipients, and ordinary buyer chat.
- **30 separate full multi-line shipping messages** (69–107 UTF-16 units,
  median about 90), including addresses, notes, contact details, multiple
  recipients, common numbers, whitespace and masked synthetic phones.
- Manually authored/annotated orthographic syllables. No model output was used
  to construct the gold labels. No private customer data, adversarial
  nonsense, or dictionary of personal/place names was collected.
- All 270 short inputs are unique and have no exact-text overlap with the
  prior 102 development, 34 tuning or 40 held-out cases. The full-message
  stratum also contains unique messages. Common subphrases naturally repeat;
  these are not 300 statistically independent samples from a known population.
- Annotation QA after first execution found unsegmented words in six rows:
  เวลา (three rows), ขยะ, สนิท, and ราคา. Corrected reference labels in both
  compared versions, left all raw inputs and both implementations unchanged.
  The final JSON hashes are in each result file. Single annotator; plausible
  alternative readings of loanwords and unmarked vowels remain a limitation.

Files: [270 short](../bench/shipping-chat-270.json),
[30 full](../bench/shipping-full-30.json),
[short results](../bench/results-shipping-2026-12-27.json),
[full results](../bench/results-shipping-full-2026-12-27.json).

## Comparison

Baseline = `d41aca1`, initial migration. Current = `41a7d95` with the
soft onset score and default span penalty 5. Both are frozen; no score/rule
tuning followed evaluation on this dataset.

| Stratum | Exact old | Exact current | Boundary F1 old → current |
|---|---:|---:|---:|
| Short (270) | 223 (82.59%) | 235 (87.04%) | 96.62% → 97.88% |
| Full multi-line (30) | 23 (76.67%) | 23 (76.67%) | 98.91% → 98.91% |
| Combined (300) | 246 (82%) | 258 (86%) | 97.13% → 98.11% |

Combined: 12 previously failing inputs fixed, zero previously exact inputs
regressed. Extra Thai boundaries 83 → 51; missed 60 → 43. Both versions
reconstruct all 300 original texts including spacing/numbers. There are two
unknown spans in each version (พาะ and มั); an exact boundary result may
include an unknown span. Strict exact + all spans recognized: 245 → 257
of 300. Bench data is not included in the published runtime bundle.

Current short-category results:

| Category | Exact /30 | Boundary F1 |
|---|---:|---:|
| Contact | 27 | 97.84% |
| Leave parcel | 28 | 99.09% |
| Delivery time | 27 | 97.96% |
| Landmark | 25 | 97.73% |
| Address format | 23 | 95.58% |
| Carrier/handling | 24 | 96.49% |
| Payment | 26 | 97.56% |
| Change/multiple recipients | 29 | 99.58% |
| Buyer chat | 26 | 98.37% |

Warm Node 24 Linux latency, interleaved on the same machine:
short (2,700 samples per version) p95 0.235 → 0.258 ms; full
(300 samples per version) p95 0.439 → 0.443 ms. No inference model
or dependency added; small timing differences are noisy.

## Error patterns

Of 42 current non-exact messages, 33 have at least one missing and extra
Thai boundary within one UTF-16 unit of each other. The main issue is a
boundary shift, not simply failing to separate every syllable. Seven have
extra-only errors; two missed-only. The most repeated errors cross a vowel
or onset/coda boundary, for example:

| Expected | Actual | Pattern |
|---|---|---|
| หน้า\|กล่อง | หน้าก\|ล่อง | steal ก into previous coda (8 messages) |
| ข้อ\|ความ | ข้อค\|วาม | steal ค into previous coda (3 messages) |
| มี\|คน\|อยู่ | มีค\|นอ\|ยู่ | cascade between neighboring syllables (2 messages) |
| ริม\|ถ\|นน | ริ\|มถ\|นน | implicit-vowel boundary ambiguity (2 messages) |
| หรือ\|เปล่า | หรือ\|เป\|ล่า | over-segment a plausible paired onset |
| ส่ง\|ฟรี | ส่\|งฟ\|รี | boundary cascade with a loanword onset |

Both result files record each miss with raw text, gold, actual, extra/missing
offsets, and unknown spans separately. The next useful work is testing
general onset/coda transition scoring or tiny boundary features on a new
development set, not adding these words to a dictionary or tuning on this
evaluation. Higher span penalty cannot fix a shift when both candidates
have the same count. Proper names remain out of scope.

## Reproduce

```sh
npm ci
npm run build
node bench/shipping-chat.mjs
node bench/shipping-chat.mjs --full
# To compare with the original PR:
git worktree add --detach ../payank-baseline d41aca1
(cd ../payank-baseline && npm ci && npm run build)
node bench/shipping-chat.mjs ../payank-baseline/dist/index.js
node bench/shipping-chat.mjs ../payank-baseline/dist/index.js --full
```

Runner measures internal Thai-to-Thai boundaries and raw reconstruction;
whitespace, ASCII, emoji and punctuation span grouping are not scored as
Thai syllable boundaries. Exact over a longer message is harder than
boundary-level F1, so report both separately. Do not interpret these
scores as field or intent accuracy without a separate Jaana ablation.
