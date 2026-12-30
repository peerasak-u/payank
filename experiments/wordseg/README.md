# Payank word segmentation experiment · v1

Research prototype, separate from the production syllable library. Goal: learn
Thai word boundaries with a small, offline classifier; test whether written
syllables and local grammatical roles help at the same weight budget.

## Try locally

Node.js 20+, no packages required for inference. All 12 frozen Int8 models and
the compiled Payank snapshot are included.

    node experiment/demo.mjs --model=grammar-32 "สามารถวางไว้ที่หน้าประตูได้เลยจ้า"
    node experiment/demo.mjs --model=lex-64 "ภาษาไทยตัดคำอย่างไร"

Output is lossless tokens and UTF-16 start/end offsets, including non-Thai
text, spaces and emojis. This is a prototype, not a production-grade tokenizer.
The CLI defaults to the dev-selected model, not a model picked using the official test.

## Experimental protocol (frozen before external test)

- **Train**: 20,000 independently authored synthetic examples, 92 template
  patterns, 645 distinct labelled token strings, 609,251 Thai boundary rows.
- **Dev**: 2,400 synthetic examples, 33 *different* patterns and partially
  held-out slot vocabulary. No shared exact text or template with train.
- Generated with deterministic seeds by experiment/generate.py; word
  boundaries are authored with the template/slot vocabulary, not copied
  from any external benchmark or produced by another tokenizer.
- No full dictionary, pretrained model, benchmark data or teacher used in
  training. This does not guarantee all labels are linguistically correct;
  synthetic patterns are narrow, and granularity conventions vary.
- Freeze all model hashes, chosen thresholds, generator/train/dev hashes,
  runtime and Payank module hashes in experiment/models/frozen.json.
  External benchmark data was downloaded after the freeze. No fitting
  or threshold search on external examples.
- Match all four approaches at 32 KiB and additionally test the
  highest synthetic-dev word F1 model.
- Audit exact whitespace-stripped NFC text overlap post-freeze.
  All seven sets: zero exact train/dev overlaps; no claim of near-duplicate
  exclusion or pretraining independence beyond this authored training pipeline.
- Use the original benchmark's unchanged word F1/boundary F1 scoring code.
  Do not redistribute benchmark data or token predictions.

## Architecture

Each candidate *character* boundary is scored by a signed feature-hashed
binary logistic classifier. Quantized weights are Int8; the learned
runtime state is a fixed-size array (16, 32 or 64 KiB).

| Approach | Features |
|---|---|
| char | Left/right/cross-boundary character n-grams, character types, positions |
| syllable | char + Payank's orthographic syllable/rule/position features |
| grammar | syllable + small, manually authored role groups (102 distinct strings) (pronouns, modal verbs, connectors, prepositions, etc.) |
| lex | grammar + exact-match hints from 256 common synthetic-training words |

Payank runs with learned spelling/context priors disabled; it supplies *soft*
features rather than mandatory word boundaries. The additional grammar roles
are hints inferred from nearby strings, not a POS tagger or a semantic model.
Thai vowel/mark constraints avoid invalid breaks. Other text uses lossless
Unicode-aware splitting. No Intl.Segmenter is used by these models; it is
only evaluated as a separate baseline.

The 256-word lexicon is derived only from synthetic training tokens. This
tests whether a small explicit lexicon is useful, not whether a full dictionary
or a rare-word dictionary would help. Hashed weights still encode lexical
patterns, even in the dictionary-free modes.

## Reproduce

    cd experiment
    python generate.py
    node --expose-gc --max-old-space-size=4096 train.mjs
    node freeze.mjs
    cd ..
    bash repro-benchmark.sh

The original freeze and all weights are committed, so the final command by
itself can rerun the benchmark without retraining. Use Node 24.24.0 for closest
reproduction. The benchmark script downloads test data separately and checks
the official SHA-256 hashes. It requires Python, numpy, pandas and pyarrow for
the benchmark, not for runtime inference.

Benchmark: [OpenThai2.0-WordSeg-Benchmark v1.0](https://huggingface.co/datasets/iapp/OpenThai2.0-WordSeg-Benchmark)
(pinned revision 08fb0d91d870da6ed3acb7bf2a5f676e88697ea0), accompanying
[Chay-intr et al., 2026](https://arxiv.org/abs/2611.21300). Seven sets:
UD Thai-TUD, Thai-PUD, Wisesight-160, VISTEC-TP-TH-2021, BEST 2009,
ORCHID, and Khammoon test. See the benchmark's NOTICE for original sources,
attributions and dataset licenses. BEST/ORCHID/Khammoon tests are for
non-commercial research evaluation only and are not included here.

## Post-freeze qualitative check

Example supplied during the experiment, after weights were frozen:
"เอกสารฉบับนี้ส่งให้ประชาชนอ่าน".

- char-32: เอกสาร | ฉ | บับ | นี้ | ส่ง | ให้ | ประชาชน | อ่าน
- syllable-32 and grammar-32: เอกสาร | ฉบับ | นี้ | ส่ง | ให้ | ประชาชน | อ่าน

The string ฉบับ occurs zero times in both generated train and dev; ประชาชน
occurs as a training token 134 times. The full example occurs zero times in
both. This is a single illustrative example, not an additional accuracy
benchmark or proof of semantic understanding. No weights were changed.

Potential follow-up: syllable standalone-word likelihood, collocation and
branching entropy as soft span priors, a lattice decoder with multiple
candidate word spans, and separate unknown-word evaluation. See Aroonmanakun
(2002), his [2007 paper](https://s3.amazonaws.com/tm-town-nlp-resources/snlp2007-wirote.pdf),
[Saffran et al. (1996)](https://infantlearning.waisman.wisc.edu/wp-content/uploads/sites/70/2017/02/SaffranNewportAslin1996.pdf)
and [khammoon (2026)](https://arxiv.org/abs/2611.13012). A syllable that is
not in a known vocabulary is not necessarily meaningless; names, borrowings
and productive compounds remain valid. These hypotheses are not implemented
or evaluated in v1. Use a new independent dev set, not benchmark error cases,
for future training or tuning.

## Results: seven external test sets, 40,073 lines

Equal-size comparison is fixed at 32 KiB weights. Lex-64 was chosen on synthetic dev only. No refitting after external scores. All predictions reconstructed the complete input.

| Model | Word F1 | Boundary F1 | Full raw bytes | Concatenated gzip bytes |
|---|---:|---:|---:|---:|
| char-32 | 69.76% | 84.61% | 57088 | 31239 |
| syllable-32 | 72.01% | 85.82% | 57092 | 32356 |
| grammar-32 | 72.77% | 86.18% | 57089 | 31217 |
| lex-32 | 72.26% | 85.79% | 61357 | 30585 |
| lex-64 | 71.59% | 85.36% | 94123 | 41677 |
| intl | 78.23% | 88.88% | built-in | built-in |

Size includes shared runtime code, all four compiled Payank ESM files, one model and its inference metadata; lex variants also include the small lexicon. Concatenated gzip is not the size of the Git branch or an installed dependency. The raw count excludes CLI and training/evaluation scripts.

| Set | char-32 | syllable-32 | grammar-32 | lex-32 | lex-64 | intl |
|---|---:|---:|---:|---:|---:|---:|
| tud | 70.82 | 73.64 | 74.44 | 73.54 | 72.97 | 82.34 |
| pud | 65.32 | 67.89 | 69.06 | 69.28 | 68.72 | 75.87 |
| ws160 | 71.27 | 73.55 | 74.04 | 73.67 | 72.48 | 75.46 |
| vistec | 67.39 | 69.54 | 70.40 | 69.99 | 69.13 | 75.81 |
| bestdd | 70.96 | 73.26 | 73.56 | 72.77 | 72.03 | 81.84 |
| orchidndd | 65.54 | 66.83 | 69.26 | 69.63 | 70.48 | 74.41 |
| khm | 77.01 | 79.37 | 78.63 | 76.97 | 75.32 | 81.91 |

All cells above are word F1 (%). Exact per-set boundary F1 and lines are in experiment/models/results-benchmark.json. Published references on the same benchmark: NewMM 70.9%, AttaCut-SC 84.0%, LATTE-WordSeg-Lite 85.6%. These are published, not independently rerun here.

The grammar-32 ablation is +3.01 percentage points above char-32 on mean word F1; Payank alone adds +2.25 points. Lex-32 loses 0.51 points compared to grammar-32 despite improving synthetic dev. Lex-64 is the original dev-selected model but scores lower externally. This indicates domain shift and overfitting to a tiny synthetic vocabulary; it does not prove that lexicons in general are harmful. Intl.Segmenter remains substantially stronger and faster.

### Synthetic dev (selection only)

| Weight budget | char | syllable | grammar | lex |
|---|---:|---:|---:|---:|
| 16 KiB | 80.46% | 81.15% | 83.21% | 82.94% |
| 32 KiB | 81.22% | 82.60% | 83.37% | 84.44% |
| 64 KiB | 81.93% | 83.53% | 84.01% | 84.90% |

Dev scoring is the original local scorer, not the official external scorer; it is used only to pick thresholds and the best dev model. 645 distinct training tokens for 20,000 templates-generated lines is very narrow. Expand independently authored lexical and contextual variety before expecting production quality; do not tune from these seven test sets.
