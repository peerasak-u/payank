# Silent trailing vowel experiment

Payank still segments written syllables, not words or guaranteed pronunciations.
A written final consonant carrying ิ or ุ can sometimes be a coda with a silent
vowel: e.g. ญาติ, ธาตุ, ภูมิ. The same surface pattern can also represent two
syllables, as in ดูสิ and หมาดุ. This is particularly relevant for Indic
loanword spellings and compounds. See the [Royal Society journal discussion
of compound readings](https://www.orst.go.th/FILEROOM/CABROYINWEB/DRAWER004/GENERAL/DATA0000/00000603.PDF#page=32)
and [DLTV lesson on unpronounced vowels](https://dltv.ac.th/utils/files/download/198931#page=2).
These examples illustrate the phenomenon, not a dictionary used by Payank.

## Implementation

An explicit vowel frame with a coda followed by ิ or ุ may emit one extra
candidate spanning the mark. No implicit-vowel frames, marked tones,
additional attached marks or existing cancellation suffixes are eligible.
The ordinary split remains available to the global path scorer.

A small penalty depends on whether the frame requires a coda, whether the
coda is in a dental consonant class, and whether the onset/next onset has
rarer Indic-associated spelling or a following recognized onset pair.
These are fallible orthographic priors, not claims about language origin.
The selected score uses -5 (required coda), -6 (dental coda), or -8 (other),
+8 for the Indic-associated onset group, and -4 for a plausible following
Indic-associated or paired onset. No word string or dictionary lookup
is introduced. The normal API, span penalty and UTF-16 offsets are unchanged.
The candidate's silent field preserves the written mark.

Examples:

| Input | Round 3 | New |
|---|---|---|
| อุณหภูมิลดฮวบ | อุณ\|ห\|ภู\|มิ\|ลด\|ฮวบ | อุณ\|ห\|ภูมิ\|ลด\|ฮวบ |
| ภูมิใจ | ภู\|มิ\|ใจ | ภูมิ\|ใจ |
| ภูมิศาสตร์ | ภู\|มิ\|ศาสตร์ | ภู\|มิ\|ศาสตร์ |
| ญาติ | ญา\|ติ | ญาติ |
| ธาตุ | ธา\|ตุ | ธาตุ |
| อนุมัติ | อ\|นุ\|มั\|ติ | อ\|นุ\|มัติ |
| หมาดุ | หมา\|ดุ | หมา\|ดุ |
| ดูสิ | ดู\|สิ | ดู\|สิ |

## Evaluation and guardrails

Baseline is commit `3e326ef4f9c2eaebedc11bd4e793e293f18422d5`.
The first exploratory grid was too aggressive: e.g. it merged หมาดุ and
other valid two-syllable spellings. It was discarded. The final grid scored
1,296 vectors on 57 synthetic development targets, including contrasts;
690 had no new target regressions and included the desired headline
correction. Of the 100 best shortlisted vectors tested across 636 existing
regression records, the selected vector ties the best tested score with zero
previously-correct exact cases lost. It does not use a special weight for
the letter ม, a terminal-position bonus or a rare-coda bonus.

The 34 supplemental targets were frozen before the final search and held
out until the weights were chosen. These are new contexts including both
silent and pronounced vowel cases, not a lexically disjoint corpus.
The target metric checks the exact spans intersecting the annotated region;
an incorrect adjacent span counts as a failure. The previously used
benchmark datasets are regression/development checks, not independent tests
for this round. Labels are synthetic, not audited or representative of
production distribution.

| Evaluation | Before | After | Newly wrong |
|---|---:|---:|---:|
| Target development (57) | 25 | 38 | 0 |
| Supplemental held-out target (34) | 14 | 24 | 0 |
| Historical regression (636; alternate fixture references honored) | 597 | 599 | 0 |
| Historical external proxy (131) | 105 | 106 | 0 |

The existing 300 shipping records improve 281 → 282 exact; the old
100-message supplemental benchmark improves 86 → 87 exact, and the old
60-message benchmark remains 56/60. Changes are อัตโนมัติ and อุณหภูมิ.
The external proxy changes ประวัติศาสตร์ and improves boundary F1 from
95.82% to 95.91%; the pinned data are the same example files used in prior
reports, not a full social-media dataset. No tuning on the external proxy
or newly held-out targets after final selection.

24 tests pass. All full-message checks preserve original UTF-16 spans.
Combined compiled JS gzip is 3,152 → 3,458 bytes (+306 B).
Interleaved 500-code-unit test (200 samples per variant, same Node 24 host):
median 1.314 → 1.306 ms, p95 2.290 → 1.876 ms; timing is noisy, so this
does not establish a universal speed improvement.

## Limits

The conservative heuristic still misses ชาติ and เหตุ. Other errors
include proper names, compounds with shared consonants, and ambiguous word
origins or meanings; it is intentionally not a general phonetic transcriber.
The same spelling may have a different reading in another context.
`analyzeSyllable` describes possible structure, while `segment` chooses the
whole path. Jaana integration remains a separate experiment.

## Reproduce

Build both the baseline commit and current branch with TypeScript; use the
baseline absolute path for the commands below. The external files are from
[saalimon/ThaiSyllableSegmenter at the pinned revision](https://github.com/saalimon/ThaiSyllableSegmenter/tree/426d2eb1eef6e0e7664f8a6b02ad814b7233c528/examples).
The optional search modifies only a temporary copy of compiled code.

```sh
npm test
node bench/search-silent.mjs /path/to/baseline/dist/index.js
node bench/eval-silent.mjs /path/to/baseline/dist/index.js \
  /path/to/external/examples/training_data.json \
  /path/to/external/examples/testing.json
```

See `bench/results-silent-search.json` and `bench/results-silent-vowel.json`
for all reported metrics and changed outputs.
