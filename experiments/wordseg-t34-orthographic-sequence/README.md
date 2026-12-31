# Payank T34 — abstract spelling-sequence grammar

An isolated-word structural diagnostic, **not a promoted tokenizer**. No explicit dictionary or original word-spelling IDs, no external context, no official benchmark input/labels/training or evaluation.

## What is learned

Four separate sequences of abstract symbols from spelling and strict Payank syllable analysis:
- written consonant place/varga group with abstract vowel, tone, and writing markers;
- separate consonant manner/varga row category (never combined into a literal consonant identity key);
- ordered onset group/cluster → abstract vowel frame → written coda category and canonical/alternative status → tone/silent marking → syllable end;
- condensed onset group → vowel frame → written coda group → next onset group, enabling direct junction transitions.

Interpolated class-conditional Markov models, orders 0/1/2 (unigram vs bigram/trigram), fixed alpha=0.5 unigram and backoff mass=4; normalized log likelihood per stream, uniform class prior. Tables contain only abstract symbol IDs and transition counts. Some coarse symbols may be correlated with individual letters, and short abstract sequences can be distinctive; absence of literal strings is not proof all lexical familiarity is removed. Payank syllable parsing itself can be wrong.

## Isolated etymology audit

Same reused T33 474-label source-held partition, 258 train and 216 held, family grouped. Pedagogical/reference examples are not representative of all Thai vocabulary or definitive etymology. Geometry baseline balanced four-class accuracy 55.23%, T33 raw summary shape 71.87%. Direct generative abstract grammar order0 57.31%, order1 55.47%, order2 60.70%. Group-crossfit score calibration with geometry 71.75/71.50/70.48%; adding grammar to full shape 70.73/70.93/70.31%. No origin-class improvement over T33 shape. Separate boundary auxiliary model refit on 357 isolated labels after excluding 94 independent exact words and 23 reserved signature matches, no overlap with reserved signatures.

## Direct wordness

More useful signal emerges by learning actual gold-token spellings vs adjacent 2–4 gold-token concatenations rather than origin:
same T33 reviewed hard T26 family-held span sample (81,246 train, 6,037 fit, 5,602 held). Only pinned reviewed hard training rows; match positive and negative weights in every exact length/syllable-count stratum. No source context enters feature vectors.

| Fixed scorer | Fit balanced AUC | Held balanced AUC | Held balanced accuracy | Held focal exact candidate recall |
|---|---:|---:|---:|---:|
| Raw shape MLP24 | .83519 | .83607 | 76.52% | 52.99% |
| Shape + origin-order2 MLP24 | .86955 | .84181 | 76.19% | 72.11% |
| Direct abstract wordness unigram | .73333 | .72761 | 63.68% | 77.29% |
| Direct abstract wordness order2 | .88749 | .88042 | 79.34% | 60.96% |

Order2 also improves within-exact-geometry-stratum AUC (weighted by matched positive/negative mass): .88810 vs raw shape .83959. But pooled **unweighted** AUC is much worse, .60424 vs .79842; natural candidate geometry/domain mix matters. This is a controlled matched-candidate ranking result, not evidence of comparable broad text segmentation quality.

## Compact frozen representation

Raw direct-model JSON 626,755B. Fixed FP16 count compression, no pruning: 147,304-byte binary and 3,099-byte metadata = **150,403B**. 2-byte bigram key, 3-byte trigram key, fixed 6-bit abstract symbol ID; FP16 count code. Held balanced AUC .880432 vs .880424 uncompressed, max score delta .0002345, 5,600/5,602 same fixed-threshold decisions; focal recall unchanged. Byte budget potentially compatible with T25 if parser shared, but no integrated production runtime selected. Origin and raw-model archival weights are outside the deployable auxiliary directory. Python/JS raw model parity across 30,720 normalized scalar scores (three orders across 256 abstract spans per model); max absolute error 1.8e-15.

## Direct whole vs split

T26 fit/held matched true-word internal fake split vs real adjacent gold-token cut, at Payank-legal syllable boundary, stratified by exact whole length, syllable count and split position. 5,094/4,742 decisions; no source context. Compare sum-normalized raw per-stream log likelihood of whole spelling with two constituent spellings; fit threshold is equivalent to per-word penalty.

Positive-word model fit/held balanced AUC .76541/.77221, held within-stratum .77112, accuracy 70.45%, focal join recall 55.80%. Wordness log-ratio difference held .70328 and origin mixture .61527. This confirms partial structural grouping signal, not a definitive word boundary algorithm.

## Decoder proof of concept

Frozen T25 boundary margins plus packed direct Markov LLR candidate DP. Optional T26-candidate-fit geometry median centering, shrunk to global threshold. Independent general 165 fit rows only for lambda selection; 174 held evaluated afterward. Unchanged T25 wins fit and held reference 88.2204%/90.5011% macro. Best nonzero raw and geometry-centered arm both lambda .025, 88.1410% fit / 90.4005% held; only 2 held outputs changed. No promotion, no official evaluation. Candidate scorer has evidence of abstract sequence learning but does not improve the actual segmenter in this test.

## Files

runtime/ contains the standalone packed auxiliary spelling scorer and strict grammar, not a full tokenizer. archive/ contains complete raw model counts compressed, class grammar tables, and diagnostic classifier weights. results/ has aggregate metrics, hashes and source scope; reproduction/ contains code requiring the original private corpus and T25/T26/T33 directory layouts. No private raw words, annotated rows, candidate identities, predictions, or benchmark input are distributed.
