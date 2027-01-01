# Payank word segmentation research log (2026-12-31)

The experimental branch preserves successful and unsuccessful results; it is not a production release or a main-branch merge.

## Constraints
- Maximum **1,440,000 runtime bytes**, including weights and runtime source.
- Preserve dictionary-free Payank syllable grammar. No explicit word, spelling or abbreviation lookup in strict models; learned weights may still encode lexical familiarity.
- Never train on the official OpenThai benchmark or use its labels for parameter/model selection. Select on independently defined fit; freeze before an optional full official evaluation. Audit exact normalized/contained overlap separately after freeze.
- Scores labeled *independent*, *family-held*, or *synthetic* are not comparable to official OpenThai scores. AI-authored examples are not human gold. A family holdout using five-character signatures is a conservative surface proxy, not proof of semantic/etymological separation.

## Frozen official results

| Version | Official Word F1 | Runtime bytes | Notes |
|---|---:|---:|---|
| [T23 exact](wordseg-t23-multi-expert-exact-v2/) | **80.6789%** | 1,227,328 | Overall score champion; active abbreviation list |
| [T24 strict](wordseg-t24-strict-nodict/) | 80.6658% | 1,226,518 | Removes explicit lists; punctuation false merges |
| [T25 strict contrast](wordseg-t25-strict-nodict-contrast/) | 80.6304% | 1,252,981 | Strict reference; much better punctuation safety |
| [T26 source criterion, hard only](wordseg-t26-source-criterion/) | 80.1186% | 1,102,363 | Source-specific training heads deleted at inference; 19.558 ms /100 vs T25 27.894 on matched pinned CPU |
| [T27 source criterion, mixed](wordseg-t27-source-criterion-mixed/) | 79.7379% | 1,102,365 | Matched independent improvement; official lower; not promoted |
| [T31 criterion experts](wordseg-t31-criterion-experts/) | 79.5081% | 1,252,477 | Retrained residuals from scratch on source-aware hard backbone; weak fit gain did not transfer; not promoted |

All official scores are frozen JS predictions across 40,073 texts / seven sets. No claim of achieving 85%. Reference speed tests are cloud CPU, not the user's Mac; compare only within the matched measurement.

## Controlled research and negative outcomes

- [T24/T25 research history](wordseg-dictionary-free-research/): confidence profile/DP, syllable lattice, small character LM residual, sparse distant context did not generalize.
- [T26 family masking](wordseg-t26-family-masking/): 251 genuinely reserved focal occurrences: matched baseline 115, shape/distant 97, lexical masking 109. Fit gains did not persist on held.
- [T27 counterfactual](wordseg-t27-counterfactual/): 98 reserved focal occurrences: baseline 55, matched replay 61, pseudoword 63. Small exploratory gain vs replay, overall/speed worse.
- [T28 native/Indic](wordseg-t28-native-indic/): shape cues 93→101/234 unseen focal, full held 81.38→81.09. Special-marker subgroup did not improve reliably.
- [T28 loan/royal](wordseg-t28-loan-royal/): novel authored transliterations 11→15/32, family-held full F1 81.47→80.84. Not origin-labeled; no official run.
- [T28 span wordness](wordseg-t28-span-wordness/): length-matched balanced AUC .745, accuracy 67.8%; shape-only recognition cannot safely rerank T25 merges.
- [T29 marker-stratified](wordseg-t29-marker-stratified/): held focal 78→91/181, gain entirely in marker-free matched controls; specific Indic cues not a reliable routing criterion.
- [T29 loan contrast](wordseg-t29-loan-contrast/): audit-clean 642 augmented/matched replay rows. Fictional held exact spans 49→121/160 with contrast, 105/160 with synthetic-only masking; real-boundary held 115→102/128 and 110/128 respectively. Natural family-held 80.58→81.10 and 80.81, below recommended strict reference on independent held. Strong shape-training signal with false-merge trade-off; no official. Preliminary pre-audit results superseded.
- [T29 hard span](wordseg-t29-hard-span-wordness/): pair whole words against adjacent gold-word concatenations; held balanced AUC .771, focal recall 115/225, but no improvement as a postprocessor.

- [T30 cross-fit criterion denoising](wordseg-t30-criterion-denoise/): 8,899 weak-label teacher replacements, 0 protected; exact matched control. Fit 87.928→87.869 (reject), held 89.758→90.004. A teacher label guess is not gold; retain source-head training as stronger matched evidence.

- [T30 full-hard loan contrast](wordseg-t30-full-contrast/): 35,668 hard rows after removing 1,131 rows containing held/fit synthetic signatures, same 642 augmented/replay. Synthetic novel span 51→95/160, masked100/160, negative separation 113→109,108/128; independent held macro 89.312→88.983,88.614. Narrow OOV benefit with tradeoff; no official.

- [T31 same-surface contextual diagnostic](wordseg-t31-same-surface-probe/): 8 authored ambiguity families, 16 contexts changing segmentation of same string. T23/T25 8/16 exact focal, 0/8 correct in both contexts. T26 source 1/8 both. Small illustrative non-human-gold probe; no training/selection.

- [T30 same-grapheme Indic contrast](wordseg-t30-indic-contrast/): 9 novel held paired cue families, 32 focal probes; replay balanced cue 76.19%, contrast 79.76%, masked 82.54%; false merges 2→1, both-context families 4→5/9. Natural held 89.302→89.266. Tiny authored set, not human gold; no official and no promotion.

- [T32 context-radius diagnostic](wordseg-t32-context-radius/): 5,325 reviewed/authored hard rows, 186,368 legal positions. Exact context collisions shrink as radius grows, but exact coverage collapses. T25 independent held radius2 seen boundary accuracy97.20% vs unseen89.55%; radius8 unseen96.93%. Descriptive coverage, not word F1 or proof of memorization.

- [T32 same-surface curation](wordseg-t32-same-surface-curation/): 570 candidate conflicts mined from reviewed/authored rows, 34 selected families manually screened, retained 26 families /99 contexts (58 mined,41 authored focal-only). Not 570 verified errors; ambiguous guidelines excluded; not human gold.
- [T32 paired-context ranking](wordseg-t32-contextual-pair-training/): 17 mined train pairs; 17 held pairs across 7 groups, only 6 mined-only pairs. Exact multiset cancellation mean 42.7/81 hashed features. Context ranking fit improves paired 4→6/11 vs natural rank, but both correct held 2/17 across all arms, held rank 8/17 vs9/17, broad independent held 87.57 vs88.48 matched natural rank, T25 90.50. Preliminary, no official/no promotion.

- [T32 post-freeze margin diagnosis](wordseg-t32-margin-diagnostic/): all 17 focal pairs finite; natural rank 2 both correct, 7 correctly ranked but fixed-threshold misses, 8 wrong-rank; contextual rank 2/6/9. Neither missing grammar edges nor threshold alone explains failures. Arbitrary preceding clause across whitespace gives identical scores in 34/34 perturbations per arm; no held pair had identical focal run, so not established as cause. No retrain/selection.

- [T33 spelling class priors](wordseg-t33-spelling-class/): user clarified focus on consonant/vowel/written-coda patterns. 474 externally grounded isolated word examples, no runtime identity lookup; source-held balanced 4-class accuracy 55.23% geometry→71.87% spelling; binary native/Indic length+syllable matched 50→84.27% (effective mass32). Candidate word vs adjacent-token concat length-matched held AUC .8361 raw spelling, .8211 raw+type posterior. Actual T25 shape-DP fit selects original baseline, no promotion/official. Separate [native/Indic](wordseg-t33-native-indic-curation/) and [Khmer/modern](wordseg-t33-loan-curation/) provenance.

- [T34 abstract orthographic sequence grammar](wordseg-t34-orthographic-sequence/): same source-held origin class order2 60.70% vs unigram57.31/raw shape71.87. Direct word-vs-adjacent-concat order2 balanced held AUC .88042 vs same symbols unordered .72761/raw shape MLP .83607; strict within-geometry AUC .88810 vs .83959; pooled unweighted AUC .60424. True merge-vs-split positive-word likelihood AUC .77221. Packed auxiliary standalone 174,379 bytes; FP16 counts preserve 5,600/5,602 candidate decisions. Packed/raw/geometry-centered LLR DP all fit selects unchanged T25. No official.
- [T34 direct Markov decoder](wordseg-t34-markov-decoder/) and [positive-word likelihood decoder](wordseg-t34-positive-decoder/): full segmental DP, independent fit chose T25; best nonzero positive likelihood showed held +0.2325pp from two changes but lost fit, not promoted.

- [T35 direct grammar boundary encoder](wordseg-t35-grammar-boundary-encoder/): 14,658 matched hard train rows, base41/geometry65/grammar65. Grammar focal family-held 99/251 vs82 geometry but fit loses; held general macro88.33 vs T25 90.50, threshold-free junction AUC worse; 257.14 ms/100 vs31.05 T25, 1,261,824 bytes. No official/no promotion. Frozen T34 vowel-frame bug เอาะ→V_AU documented, 1,606/236,797 train junctions and 12/2,138 independent held affected-frame uses; impact unknown, future exact-frame regression spec.

- [T35 post-freeze OpenThai diagnostic](wordseg-t35-grammar-boundary-encoder/OFFICIAL_DIAGNOSTIC.md): all 40,073 rows / 7 pinned sets, frozen T25 80.6304 Word F1, T35 base 79.3964, geometry 79.0295, grammar 77.1583; boundary F1 90.6169/90.0076/89.8286/88.8645. Grammar loses to geometry in all seven sets; no tuning or promotion. Zero exact normalized and contained official full-row overlap (>=32 chars) in hard pool and independent references.

- [T36 direct packed low-bit weights](wordseg-t36-packed-shrink/): T25 frozen 8-bit weights quantized via weight-only integer codebooks, 13 arms, direct random-access packed lookups (no full expansion), exact binary abbreviation MLP. 4-bit 638,458 B / OpenThai 80.3346 / 23.883 ms per 100; 3-bit 488,930 B / 79.7607 / 26.318 ms; T25 1,252,981 B / 80.6304 / 24.400 ms matched CPU. Fit-only selected 3-bit smallest qualified and 4-bit best fit. 2-bit 339,416 B loses independent accuracy. No Pages changes.

- [T37 smaller distilled backbone](wordseg-t37-tiny-backbone/): 32K–256K coefficients, no experts or router; 299,837 B / 77.4516 Word F1 / 17.320ms per 100, 168,782 B / 76.0396 / 16.821ms. Fit tolerance missed; diagnostic only.
- [T38 sensitivity-aware packed quantization](wordseg-t38-sensitive-quantization/): 357,854 B / 77.8586 / 24.667ms (2-bit base) and 514,419 B / 79.8907 / 30.258ms (3-bit base plus 8,192 exact numeric residuals). Fit-only selection and frozen official diagnostic; no promotion.

- [T39 discrete coordinate quantization](wordseg-t39-coordinate-quantization/): 2-bit base with unchanged 3-bit experts/router improved 357,853 B from T38 77.8586 to 79.8414 Word F1, 24.163ms/100. Train-only approximation of original base sums.
- [T40 block-local codebooks](wordseg-t40-block-codebooks/): 554,925 B / 80.4919 Word F1 / 28.101ms, 55.71% smaller than T25 and only 0.1385pp lower; 362,414 B / 78.3448.
- [T41 full-margin coordinate distillation](wordseg-t41-full-margin-quantization/): 357,854 B / 79.8929 Word F1 / 25.555ms. Preserve T25 logits accounting for quantized expert deltas. [T42 block coordinate](wordseg-t42-block-coordinate/): no fit gain from further coordinate sweeps; no official.

- [T43 ternary codebook](wordseg-t43-ternary/): 308,981 B / 77.3783 Word F1 / 28.116ms; no improvement.
- [T44 folded residual experts](wordseg-t44-fold-experts/): one residual table, no router; 314,582 B / 79.8835 / 19.468ms.
- [T45 fully distilled no-expert](wordseg-t45-fold-distill/): 300,988 B / **79.9210** / 18.198ms; code-space training approximates full T25 logits with 2-bit base only.
- [T46 folded 3-bit/full-margin block](wordseg-t46-fold-block3/): 445,655 B / 79.1308; no gain.
- [T47 factorized hash backbone](wordseg-t47-factorized-hash/): 2×262,144 coefficients rather than 1,196,032 total, 231,449 B / 79.3162 / 19.972ms; no expert/router.
- [T48 runtime trim](wordseg-t48-runtime-trim/): 296,302 B exact F64 abbreviation serialization or **291,050 B F32**; both output digests identical to frozen T45 on all 40,073 official rows and 339 independent rows. Word F1 79.9210, boundary90.2435, warm 19.158 ms/100 for F32. New practical compact reference.

- [T49 spelling guard](wordseg-t49-spelling-guard/): no fit benefit or promotion.
- [T50 teacher transfer](wordseg-t50-teacher-transfer/): LATTE-inspired mixed criteria, same compact inference. 291,141 B / 79.7966 official diagnostic; 422,253 B / 80.6970 diagnostic. Independent held 2-bit combined objective 90.781 vs T48 88.885; VOA gain with dialogue tradeoff. External teacher's disclosed ORCHID/khammoon near-duplicates mean these are not clean independent benchmark upgrades.
- [T51 tiny stacked residual](wordseg-t51-tiny-refiner/): all 12 arms select zero residual strength. No promotion.
- [T52 broad teacher](wordseg-t52-broad-teacher/): 2,724 audited fresh pseudo rows. 291,141 B / 79.9087 diagnostic; 422,248 B / 80.7049 matched continuation; broad 422,252 B / 79.6820. Same external lineage; no robust gain from quantity.
- [T53 ultra-small CNN](wordseg-t53-multiscale-neural/): own 72,362 B / 74.5177; external 72,368 B / 73.1845 diagnostic. 38,337 trainable parameters with dilated depthwise blocks and syllable features. Both hybrid fit gains below 0.3-point gate. No promotion. External-derived weights are privately archived pending separate treatment of LATTE's CC BY-SA model-license terms; public own package and source/aggregate only.

- [T54 own teacher](wordseg-t54-own-teacher/): 888 authored, 856 legal before blind review, 576 accepted /456 train, short boundary agreement98.12%. Local exact-anchor correction 291,050 B /79.8827 OpenThai, new held objective84.81→85.12, no promotion.
- [T55 mixed structure](wordseg-t55-mixed-structure/): 466 authored, 321 consensus accepted; fit-selected structural URL/email/handle/hashtag rules, unchanged weights. Held mixed F1 79.49→95.24, official 79.9210→**80.2000**, boundary90.4230. Trim exact parity at **291,344 bytes**, 19.881ms/100 vs T48 19.183ms.
- [T56 natural raw own labels](wordseg-t56-real-teacher/): 400 licensed natural texts, 327 consensus accepted, 283 train. Matched synthetic-only, real-only, combined 982 train correction. Fit gain below 0.3pp gate, no official/no promotion. No raw data published.

- [T57 numeric structure](wordseg-t57-numeric-structure/): 48 original numeric/English contrasts, 18 strict consensus. Fit selected file/version/signed/code structure; held 7/7 structured spans vs 4/7, official **80.2304** Word F1 /90.4538 boundary, 291,709 B, warm 20.545 ms/100. Same T55 weights and no dictionary.
- [T58 active repair](wordseg-t58-active-label-repair/): 600 existing training rows blind reviewed; 492 accepted. Agreed legal old label disagreement active18.96% vs random6.09%; 84.33% extra cuts, 930 active label errors already predicted correctly by T55. In-place packed repair fit gain below gate, no official/no promotion. Dataset audit supports broader own teacher repair rather than more runtime.

- [T59 scaled active repair](wordseg-t59-scaled-label-repair/): additional 1,200 raw train rows independent dual review, 855 accepted; original label disagreement active14.12% vs random5.60%; T58+T59 4,126 old consensus label differences.
- [T60 continuous teacher](wordseg-t60-continuous-teacher/): own offline full-precision teacher → packed, fresh held +0.53pp, official80.1720 vs T57 80.2304, 291,708 B. No promotion.
- [T61 clean-room](wordseg-t61-clean-room/): 2,329 own dual-consensus train texts, 58,285 legal positions, no old weak labels or weights; mixed control includes remaining weak 33k pool. 291KB float clean75.4980/mixed78.2501 OpenThai; 1.078 MB clean76.0208/mixed79.7420. Clean corpus data efficient but coverage not enough, keep original as control.
- [T62 matched label quality](wordseg-t62-matched-label-quality/): same 1,347 texts and 35,178 legal positions, only 4,126 label differences. 1.078MB held old73.41→80.83 with clean labels, official73.5572→74.1118; 291KB held72.76→77.74 but official71.5045→71.3338. Strong reason to clean labels; not yet reason to delete old corpus.

- [T63 clean expansion](wordseg-t63-clean-expansion/): 1195 new licensed natural raw texts; 775 consensus accepted, 636 train.
- [T64 clean learning curve](wordseg-t64-clean-learning-curve/): 2965 clean train rows, 291KB float OpenThai75.7390, 1.078MB float76.5987; new held T63 F1 rises89.40→92.93 at 291KB float.
- [T65 quality teams](wordseg-t65-quality-gate/): 747 third reviews across seven lanes, 49 local-context groups (7 legitimately context-dependent), random150 accepted audit99.14% short boundary agreement, separate short/long masks, 1623 old union masks→324 short seed, 346 short decisions changed; 2965 combined rows.
- [T66 quality ablation](wordseg-t66-quality-ablation/): 291KB clean packed original65.6865/mask-only66.4850/quality-only67.2034/volume66.6565/quality+volume68.8819; float quality+volume76.0614 at291KB and76.8689 at1.078MB.
- [T68 exact-zero clean distill](wordseg-t68-clean-distill/): 45,948 B 74.6147; **95,101 B 77.3291**, 291,708 B 77.2867 Word F1. Own clean teacher only, no legacy labels or inference dictionary. Compact clean-room candidate; T57 remains higher overall.

- [T67 targeted clean](wordseg-t67-targeted-clean/): 981 authored across six specialist teams, 926 legal, 802 consensus, 608 train. Third review135 (189 short masks resolved), random accepted audit99.90% boundary agreement among 80 high. Coverage gaps improved, zero exact overlap.
- [T69 targeted clean growth](wordseg-t69-clean-targeted-growth/): 3573 clean-only train, 96251 legal positions, no old labels; new family held gains on 291KB/1.078MB float, broad older reference mixed result.
- [T70 targeted clean 2bit](wordseg-t70-targeted-clean-distill/): **45,948 B 75.5394**, **95,102 B 77.9492**, 291,708 B 76.8322. No external teacher/old weak labels, official frozen. 95KB warm18.934ms/100 vs T57 21.394. Strict OOV small sample reported. T57 remains highest practical overall, tiny clean candidate improves with quality and coverage.

- [T71 stratified coverage](wordseg-t71-coverage-repair/): 987 original rows, 783 dual consensus; 560 train, 149 third-review target rows, random100 audit81 high exact, 19 uncertain, 39 remaining short masks.
- [Clean dataset manifest gate](wordseg-clean-dataset-gate/): 3573 and 4133 clean versions zero exact/contained raw overlap with pinned official/prior independent fit/held; zero reconstruction/whitespace/nesting failures. No human-gold claim.
- [T73 clean growth](wordseg-t73-clean-coverage-growth/): 4133 train-only, 112508 legal positions; T71 held291KB float82.33→84.00, 1.078MB84.88→86.81. No weak labels.
- [T74 clean distill](wordseg-t74-clean-coverage-distill/): 45,949 B74.6918, **95,103 B78.1171**, 291,710 B77.8821 Word F1. Same clean-room constraints, no fixed dictionary. OOV small-sample counts and speed diagnostics retained. T57 still best compact overall.

- [T72 broad raw reannotation](wordseg-t72-broad-reannotation/): 1,500 original training raw, 1,185 accepted, 229 third reviews, random150 audit99.67% boundary agreement on149 high; original weak Wiki label disagreement8.30% vs others2.72–3.64%. Old labels not used in training.
- [T75 clean broad growth](wordseg-t75-clean-broad-growth/): 5,318 clean rows, 142,375 legal positions, zero exact/contained official/prior independent raw overlaps. Broad independent float held gain; official student below.
- [T76 clean distill](wordseg-t76-clean-broad-distill/): 45,946 B75.7576 /95,100 B76.9944 /291,706 B76.8563. 95KB regresses versus T74 78.1171; no replacement. 46KB improves.
- [T78 own soft raw transfer](wordseg-t78-own-soft-transfer/): add own clean float teacher soft logits on prior raw without weak labels; no selected fit gain, no official.
- [T79 balanced teacher](wordseg-t79-balanced-clean/) / [T80 packed](wordseg-t80-balanced-clean-distill/): row-length balance and hard-short improve float teacher held, packed gain on repeated held not fit, no official/no promotion.

- [T77 focused Wiki](wordseg-t77-wiki-focus/): strict gate 1260/1500, 913 exact, 347 masked; 788 third/audit reviews, independently audited 110 high (99.46% S boundary agreement). No human-gold claim.
- [T81 strict clean growth](wordseg-t81-strict-wiki-growth/): 6571, 203254 legal positions; zero final normalized overlap, strict mask budgets; retained existing grammar but removed legacy cache reads.
- [T82 clean distill](wordseg-t82-strict-wiki-distill/): 45,947 B75.0146 /95,101 B77.8801 /291,710 B78.6300. Recover 95/291 from T76; T74 and T57 remain best at respective budgets.
- [T83 codebook calibration](wordseg-t83-balanced-codebook/): row-frequency reweighting and tempered/uniform train-only calibration, same 2-bit; no fit gain vs count baseline.

- [T84 original context corpus](wordseg-t84-context-diversity/): 330 raw / 110 frozen families, 872 blind reviews, 206 strict accepted (148 train, 31 fit, 27 held), 36 separate partial stable-boundary diagnostics. Explicit selection bias, no public raw.
- [T85 quality/cohort weighting](wordseg-t85-quality-cohort/): same v6 positions, quality weighting float slight fit gain, no held improvement. T89 95 KB failed fit.
- [T86 clean v7](wordseg-t86-context-growth/): 6719 / 209141 supervised positions, zero final raw overlap including new T84 evaluation partitions.
- [T87 exact-zero compact](wordseg-t87-context-distill/): 45,946 B75.2951 /95,102 B77.6945 /291,710 B79.0364. Best clean-only 291KB so far, retains old practical champions.

- [T88 non-Wiki reannotation](wordseg-t88-nonwiki-quality/): 1200 original raw /2400 A/B+326 C/audit, 1100 strict accepted, 127 high random audit99.80% S boundary agreement; 176 new stable types, 2833 pairs, 4566 triples.
- [T90 clean v8](wordseg-t90-nonwiki-growth/): 7819 train /234719 supervised legal positions, zero final raw overlap.
- [T91 exact-zero compact](wordseg-t91-nonwiki-distill/): **45,949 B76.7379**, 95,100 B75.9398, 291,710 B78.8471. Tiny improves; 95/291 retained prior champions.

- [T95 lossless prefix pack](wordseg-t95-lossless-pack/): 43,132 B76.7379%, 73,541 B78.1171%, 193,305 B79.0364%, 239,175 B80.2304%; all restored weights exact SHA, 100/100 prediction parity, one-time decode only, memory unchanged.

- [T96 lossless rANS pack](wordseg-t96-rans-pack/): 41,442 B76.7379%, 63,381 B78.1171%, 139,080 B79.0364%, 230,528 B80.2304%; all byte SHA and 100/100 predictions exact. More compression, one-time decode up to12ms; same packed RAM.

- [T92 targeted original contrasts](wordseg-t92-contrast-coverage/): 720 raw /190 families, 1871 blind reviews; 403 train, 84 fit,76 held strict; 97 separate partial diagnostics. S313 new stable types in403 rows (vs T88 176 in1100), improved shape/mixed breadth. 
- [T93 strict clean v9](wordseg-t93-contrast-growth/): 8222 train,250481 legal supervised positions, zero final raw overlap.
- [T94 exact-zero compact](wordseg-t94-contrast-distill/): 45,949 B76.5502 / **95,101 B78.6738** /291,710 B78.9265. Best clean95KB new; old tiny and291 retained.
- [T97 localized uncertainty](wordseg-t97-localized-uncertainty/): two post-blind localization experts, 2/29 stable enough, no model training.
- [T100 lossless new compact champion](wordseg-t100-compact-champion/): **76,702 B78.6738**, exact weight SHA and prediction parity, 17.90 ms/100 warmed.

- [T104 conservative source trim](wordseg-t104-trim-package/): 73,403 B78.6738%, 38,143 B76.7379%, 60,082 B78.1171%, 135,781 B79.0364%, 227,229 B80.2304%; T100 tokenizer output identical on all pinned 40,073 raw texts, no labels read/tuning.

- [T98 diverse structural raw](wordseg-t98-diverse-raw/): 1195 raw, 1048 strict accepted, 2863 blind C/A/B, 682 stable new S types, 402 shape types. 99.80% random high S boundary agreement.
- [T101 clean v10](wordseg-t101-diverse-growth/): 9270 /282579 supervised positions, zero final raw overlap.
- [T102 compact](wordseg-t102-diverse-distill/): 45,946 B76.6547 /95,098 B78.0288 /291,709 B79.7790. Best strict clean291; smaller T94 retained.
- [T105 own clean ensemble distill](wordseg-t105-own-ensemble-distill/): frozen smaller Pareto candidate65,861 B77.8454, no promotion.
- [T106 lossless T102](wordseg-t106-near80-pack/): 145,028 B79.7790, 68,824 B78.0288, exact parity.
- [T108 fit errors by category](wordseg-t108-fit-error-audit/): names and rare spelling remain hardest. Aggregate only, no exact fit training.

- [T99 long lexical coverage](wordseg-t99-long-lexical-coverage/): 480 raw,1282 blind reviews,241 strict train,44 fit,40 held. Stable long >=11 chars 7.13% S,10.00% L vs2.90%/4.92%.
- [T103 clean v11](wordseg-t103-long-lexical-growth/): 9513 train,293572 legal positions, zero final leakage.
- [T107 compact v11](wordseg-t107-long-lexical-distill/): 45,946 B76.3869 /95,101 B78.1868 /291,710 B79.1451. Targeted long coverage improved, aggregate score did not; no promotion. Controlled data-factor experiments next.

- [Controlled data study](CONTROLLED_DATA_STUDY.md): five matched experiments plus paired held validation; clean labels +1.549pp held (95% bootstrap .744–2.309), structural-diversity package +.980pp mean, hard-L −1.356pp; matched repeat vs full uncertain. 
- [T110 label quality](wordseg-t110-label-quality-ablation/), [T111 matched cohort](wordseg-t111-cohort-ablation/), [T112 selection](wordseg-t112-selection-ablation/), [T113 quantity](wordseg-t113-quantity-ablation/), [T114 granularity](wordseg-t114-granularity-ablation/), [T115 paired held](wordseg-t115-paired-held/): fit-frozen, causal controls and aggregate diagnostics.
- [T117 compact champion](wordseg-t117-hardS-champion/): **69,034 B78.8359%**, full raw parity, hard S fit-selected candidate evaluated once. Prior champions retained.

- [T116 active correction](wordseg-t116-active-correction/): 1200 raw, 877 strict, old label disagreement15.42% active vs5.97% random. Clean dataset v13 10,698 rows, zero overlap.
- [T123 true QAT](wordseg-t123-qat/): from-zero 2-bit forward/STE, **64,075 B78.8947%**, full 40,073 raw parity.
- [T124 feature ablation](wordseg-t124-feature-ablation/): drop 10 paired literal features improves float fit +.446pp; conventional compact no win at 69KB cap.
- [T125 compression diagnosis](wordseg-t125-compression-error/): 150 float-only correct vs381 both wrong, fit only.
- [T129 corrected QAT](wordseg-t129-corrected-qat/): 64,817 B79.0003%, decay from zero, fit-frozen cap winner.
- [T130 QAT with fewer literal features](wordseg-t130-qat-dropPairs/): **67,725B79.2897%**, exact all pinned raw prediction parity.
- [T131 corrected QAT/dropPairs](wordseg-t131-corrected-qat-dropPairs/): **60,219B79.5136%**, current small champion; 31 active features, full40,073 parity. Warm CPU17.76ms/100, similar to previous17.51, no speedup claim.
 
- [T109 name-context corpus](wordseg-t109-name-context/): 600 original; 308 strict train; T120 name-held85.46→87.86, overall fit not promoted. 
- [T118 full hard-S](wordseg-t118-hardS-full/): all S-trusted v11 vs both S/L trusted, fit lower; no promotion.
- [T119/T120 clean v12 name growth](wordseg-t119-name-growth/), [compact](wordseg-t120-name-distill/): 9821 clean rows, hardS name improvement but aggregate fit lower.
- [T121/T122 active v13](wordseg-t121-active-growth/), [conventional compact](wordseg-t122-active-distill/): 10698 clean rows, best conventional within cap below incumbent.
- [T126 active/random matched](wordseg-t126-active-random-ablation/): exact148 rows,4338 trusted positions each; active error enrichment does not improve matched compact fit.
- [T127 isolated active growth](wordseg-t127-isolated-active/): omit T109, fit slight gain vs combined under69KB but below T117; no promotion.
- [T128 split hash](wordseg-t128-split-hash/): zero cross-family collisions, compact fit loss, no promotion.
- [T143 independent natural reserve](wordseg-t143-natural-reserve/) and [T144 independent original reserve](wordseg-t144-fresh-reserve/): 800/360 raw validation only, dev/sentinel frozen; NEVER train on these or near duplicates. [T146 robust selection preregistration](wordseg-t146-robust-selection/): equal prior fit cohorts + balanced independent dev; sentinel only after candidate selected. No labels/individual examples published; pending blind annotation.

## Current direction
Payank's structure should provide **probabilistic** priors rather than hard rules or mandatory etymology classes: native Thai-like syllable structure, Indic consonant sequences and silent/implicit vowel marks, Khmer-like weak presyllables and clusters, modern transliteration and adapted codas, plus mixed/unknown forms. Royal register is context, not one etymology. Common cues can cross word boundaries (45.3% of Pali-compatible grapheme-pair occurrences in one held diagnostic). A span-level type estimate should combine contextual evidence and phonology, with no forced origin label.

Most promising matched evidence so far: model source-aware training-only heads reduce inconsistent weak source labels, and carefully designed family-disjoint counterfactual examples improve particular OOV regimes. Next test these at encoder/teacher training rather than adding runtime dictionaries or more postprocessing. Keep failed arms and audit details alongside successful ones.

Raw private corpora, held rows, target identities, prediction rows, and augmentation generators that expose challenge identities are not in public archives. Each research directory documents its assumptions and limits.
