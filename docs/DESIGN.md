# Design decision: orthographic syllables, not words

The original `js/wordy.js` (commit c7257c3, 2015-06-09) contains vowel,
initial-consonant and final-consonant tables plus regex-based analysis, tone
mark and poetry helpers. It analyzes one candidate spelling and recreates
regular expressions in nested loops. It does not expose a sentence
syllabifier. The new TypeScript library migrates the linguistic idea into a
pure API; it does not replace or claim compatibility with every old verse
helper or DOM action.

## Contract

1. `segment(input)` returns ordered contiguous spans covering every UTF-16
   code unit exactly once, with text equal to input.slice(start, end).
2. Thai runs are separated from other text. Other runs (including whitespace,
   Thai digits, punctuation and emoji) are preserved as-is.
3. A syllable is a written, structurally plausible span, not necessarily an
   entire lexical word. A non-matching run is emitted as `unknown`; no input
   is silently discarded. Marks remain attached to the preceding base when
   possible. No normalization, correction or pronunciation is attempted.
4. `analyzeSyllable(text)` returns the best full-spelling grammar analysis or
   null. `tone` is the written tone mark, **not** phonetic tone; coda and onset
   are written forms, not sounds. The numeric score is internal.
5. `syllableBoundaries` reports endpoints only of recognized syllable spans;
   indexes can be used as auxiliary features in another char-level model.

## Grammar

The table in `src/phonology.ts` represents each vowel frame by a leading
vowel, onset, tail pattern and final-consonant policy (optional/required/none).
Recognized initial clusters include common ร/ล/ว combinations, ห นำ,
อย and common written irregular clusters. Vowels can surround the onset
(เ-ีย, เ-ือ), be above/below it, be written with า/อ/ว or be implied.
Coda families and common written double-final forms are modeled explicitly;
silent consonants marked ์ remain part of the span. We never strip them
from the returned text. These are spelling rules, not all Thai pronunciation
rules. Loanwords, unmarked short vowels, consonant clusters that could belong
to adjacent syllables, and proper names may remain ambiguous.

Compile all bounded frames once. At each offset, enumerate legal spans.
Score explicit or compound vowels higher than implied vowels; reward a legal
coda. Use a backward dynamic program to maximize total structural evidence
minus a per-span cost. Deterministic ties favor a shorter span. A greedy mode
using identical candidate frames is a benchmark ablation. Since maximum
candidate length and grammar size are fixed, the number of positions and
memory are linear in input length. Rule-only decoding performs no lookup.

## Limitations / future work

Examples such as สกลนคร can be difficult because multiple plausible
coda/onset assignments exist. A dictionary-free grammar alone cannot infer
meaning or pronunciation. Never use its segmentation as a destructive
preprocessing step in Jaana. Keep the raw character stream and test adding
boundary flags, span lengths and shape categories; measure note and address
accuracy, size and p95 with and without the feature. If context is necessary,
a tiny learned boundary scorer can help select existing candidates. The
round 7 prior is documented below.

Independent related work:
- [Thai orthography notes](https://r12a.github.io/scripts/thai/th.html)
- [Syllable-based Neural Thai Word Segmentation (COLING 2020)](https://aclanthology.org/2020.coling-main.407/)
- [PyThaiNLP tokenization and TCC](https://pythainlp.org/docs/5.4.0/api/tokenize.html)

Thai character clusters, syllables and words are different units. The
implementation is independent; the references describe the problem and
possible downstream uses, not a source of copied rules or code.

For the December 27 tuning round, recognized two-consonant onset candidates
receive one additional point of structural evidence. This is a soft preference
only; the global path search and shorter-span tie-break remain. At that point the default
span penalty was 5, configurable through `SegmentOptions.spanPenalty`.
Higher values favor fewer recognized spans in the global objective; they do
not resolve pronunciation, and extreme values may change unknown spans.
The local greedy ablation compares candidates starting at one offset, so the
same constant penalty cancels in that comparison.

The next structural search (December 27, round 3) lowered the reward for
attaching codas, especially implicit-vowel codas, increased the reward for
licensed implicit-vowel paired onsets, and set the default span penalty to
6.5. Grammar-frame scores are precomputed when frames are compiled; the
dynamic program, candidate lattice and UTF-16 span contract remain unchanged.
Written-tone closed candidates with explicit vowels incur one point of
penalty: this balances structurally possible but often misleading coda
attachments with the competing next onset. This is not a hard prohibition
on closed syllables with tone marks; no word lookup is introduced.

## Optional learned spelling prior (round 7)

The default global score now adds a signed, learned half-point weight for
64 exact candidate spellings. Unknown spellings contribute zero; the table
never creates a candidate or overrides the dynamic program. Its entries
are syllable spellings, not words, and include both positive and negative
weights. `lexicon: false` gives identical round 6 decoding; greedy and
single-spelling analysis never use the prior. The data is bundled even when
the option is disabled. Training is offline and no inference model is
loaded. See [the experiment](LEXICON-2026-12-27.md) for reproduction and
remaining errors.

## Adjacent-spelling context (round 8)

A sparse signed bigram table adds evidence to two **adjacent, recognized**
syllable spellings. Because the next best suffix can depend on which
spelling precedes it, the decoder retains a state for each grammar edge
rather than only one suffix at each offset. Equal scores prefer shorter
spans; analyses for duplicate endpoints have identical spelling priors.
Unknown spans and non-Thai boundaries never contribute a pair score.
Candidate and adjacency sizes remain bounded by the grammar.

There are no forced spans, dictionary-only edges or learned word boundaries.
The model is just small offline-generated weight tables. Disabling context
restores round 7 exactly; disabling lexicon also disables context, restoring
the grammar-only round 6 decoder. See [the round 8 report](CONTEXT-2026-12-27.md).
