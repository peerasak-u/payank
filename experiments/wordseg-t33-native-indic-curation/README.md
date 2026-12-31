# T33: spelling-regime audit, native Thai vs Indic borrowings

## Scope
Isolated source-grounded vocabulary labels used only for offline diagnostics of orthographic evidence. This is not word segmentation, no context or token ranking, and no word dictionary or identity lookup is shipped. Native-like is the pedagogical or comparative source label, not a new independently established historical etymology. Pali and Sanskrit labels follow the documented borrowing source when specified. Dual/blended Indic forms form a separate label; omit them from a forced three-way Thai/Pali/Sanskrit origin score, or merge them in an explicitly binary native-vs-Indic task.

## Provenance
- [DLTV Thai native worksheet (M2)](https://dltv.ac.th/utils/files/download/52415): semantic types, canonical coda examples, multi-syllable native forms.
- [DLTV Thai native and loan worksheet (M3)](https://dltv.ac.th/utils/files/download/34091): native exceptions and vowel examples.
- [Thai Grammar for Teachers, Hatyai University](https://learn.thaimooc.ac.th/assets/courseware/v1/e710d6a85fb154861d77cbb3c6c1c77d/asset-v1%3AHU%2B00187%2B0%2Btype%40asset%2Bblock/thai_ep1_3.pdf): native semantic class examples, not selected solely for a particular grapheme cue.
- [SSRU comparative Tai lecture, THI1316](https://ssrudlp.ssru.ac.th/data-file/topics/materials/20260227-142231-d52f550dfbeb0a2c778da29df70c6a61-%E0%B8%A0%E0%B8%B2%E0%B8%A9%E0%B8%B2%E0%B8%96%E0%B8%B4%E0%B9%88%E0%B8%99.pdf): slides 19–20 comparative Tai cognate examples, a separate pedagogical comparative source, not an original reconstruction. See [Pittayaporn (2009), The Phonology of Proto-Tai](https://ecommons.cornell.edu/entities/publication/99c98876-889e-4e62-b4e8-8e5bfe40d2e9) for original historical phonological study and the distinction between inherited resemblance and convergence.
- [DLTV Pali worksheet](https://dltv.ac.th/utils/files/download/69336), [DLTV Sanskrit worksheet](https://dltv.ac.th/utils/files/download/128695), [DLTV P3 loan-source table](https://dltv.ac.th/utils/files/download/64412): explicit origin-labeled educational examples.
- Chittapa Sarapadnuke Chaipunya (2024), [Loan Word: A Case Study of Pali and Sanskrit Loan Words in the Thai Language](https://so06.tci-thaijo.org/index.php/husojournal/article/view/270456), [PDF](https://so06.tci-thaijo.org/index.php/husojournal/article/download/270456/182396/1108894): analyzes Royal Academy volume of Pali/Sanskrit Thai loanwords, sections on exclusive/chosen borrowing source, paired variants, shared forms, blends, and spelling adaptation. The Thai description "คำเดี่ยว" is not necessarily a single pronounced syllable; examples include multi-syllabic forms. This source is selected for borrowing type rather than a spelling-rule demonstration and is held separate from the educational cue sets.

Private records store each isolated word, source URL, label provenance, source kind, family identifier, and split. Explicit lexical source takes priority over inconsistent educational cue examples. Some commonly used words have uncertain origin or intermediary borrowing, so the educational dataset is not authoritative etymological gold. Words with inconsistent claims not independently resolved are not forced into a pure class. No original long text passages copied. No official benchmark input or annotation used.

## Label and split composition
328 distinct isolated words; 291 non-overlapping family groups, with cross-label spelling variants and conservative near-relative groupings kept in one split.

| Label | Train | Fit | Held | Total |
|---|---:|---:|---:|---:|
| Native-like | 62 | 29 | 19 | 110 |
| Pali | 19 | 9 | 52 | 80 |
| Sanskrit | 30 | 13 | 66 | 109 |
| Shared/blended Indic | 0 | 0 | 29 | 29 |

The academic and comparative sources are primarily held out deliberately. Some pedagogical examples related to academic families also fall into held. This is a **source-shift diagnostic**, not an equal-count random held split. ThaiMooc/DLTV native and loan lists are educational examples and biased toward demonstrating their stated categories/cues. The comparative held native sample is very small. The data are not representative of all Thai vocabulary or real texts.

## Observed spelling cues
Counts below use explicitly written isolated graphemes, except for separately labeled grammar hypotheses. Counts not pronunciation gold.

| Structural cue | Native-like (110) | Pali (80) | Sanskrit (109) | Shared/blended (29) |
|---|---:|---:|---:|---:|
| Written tone mark | 40 | 0 | 0 | 0 |
| At least one rare consonant (traditional learned-spelling set) | 7 | 28 | 52 | 6 |
| ศ or ษ | 2 | 1 | 36 | 3 |
| ฤ or ฦ | 0 | 0 | 8 | 0 |
| รร | 0 | 0 | 17 | 0 |
| Silent mark | 0 | 7 | 26 | 3 |
| Final graph in canonical coda set กดบงนมยว | 69 | 13 | 10 | 6 |
| Pali-compatible adjacent varga pair | 2 | 24 | 7 | 0 |
| General graph adjacency | 39 | 60 | 104 | 17 |
| ไม้ม้วน ใ | 8 | 0 | 0 | 0 |
| Above/below vowel graph | 43 | 64 | 63 | 14 |

- Starting grapheme tone classes overlap substantially: native-like mid/high/low 35/31/44; Pali 40/10/30; Sanskrit 45/21/41 with 2 first-vocalic graphs (ฤ/ฦ not assigned a consonant tone class). This is evidence at most, not a categorical indicator.
- Pali-compatible adjacent consonant same-varga pairs in source-held: 0/19 native, 12/52 Pali, 3/66 Sanskrit. It is a sparse and fairly specific cue in these data but weak recall and not exclusive to Pali. Repeated graphs may be Sanskrit ro-han or a native graph cluster, not Pali gemination. Sanskrit-like non-native R/Y pairs are more frequent in Sanskrit (30/66 source-held vs 7/52 Pali). Thai spelling adaptation and multiple sources can obscure or change the historical cue.
- Orthographic terminal char is not guaranteed to be a phonological coda (e.g. vowel-completing, silent, or consonant clusters). As a separate **Payank grammar hypothesis** with dictionary and contextual lookup disabled, estimated final-syllable alternative/complex coda is 0/110 native, 21/80 Pali, 41/109 Sanskrit, 14/29 shared/blended. Grammar segments are not human phonological annotation and cannot establish origin.
- Cue exceptions are retained: seven native-like words contain learned-spelling-set consonants, and one source-attested adapted Pali word contains a Sanskrit-associated grapheme. Numerous short, unmarked dual Indic forms resemble native orthography.

## Controls and interpretation
Length is a major confound: source-held mean code units native 2.95, Pali 5.44, Sanskrit 5.27, shared/blended 3.86. Educational native examples heavily favor simple syllables. Source-held native length distribution is 2:6, 3:10, 4:1, 5:2. Exact three-way length matching yields only five examples per class, and binary native vs collapsed Indic matching at most sixteen per class. Any classifier should report macro per class, a length-only baseline, length-matched subgroup and feature ablation. Unmatched raw classifier accuracy would overstate spelling-origin generalization. No claim in this audit that these features improve word segmentation. Etymology probabilities can be soft spelling priors, but language-source labels do not determine word boundaries, especially for mixed or ambiguous compounds.

Run the generic aggregate script with authorized private vocabulary and the existing Payank grammar. Only this report, aggregate JSONs and aggregate-only feature script are public-safe; raw isolated word records and generation script are private (no dictionary to deploy).
