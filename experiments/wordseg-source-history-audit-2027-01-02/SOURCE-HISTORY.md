# Source-family audit — public metadata only (T348)
Scope: 317 tracked public experiment README/report/study/preregister/source-manifest/source-aggregate files selected by name via git ls-files. Examined source-family names, source provenance/license statements and row/count metadata only. No gold/held label files, raw evaluation text, prediction files or official benchmark data opened. This is a surviving-metadata inventory, not proof that every historical source is recoverable; family absence searches are not evidence of raw disjointness.

## Confirmed earlier source families (do not claim family-new)
| Family | Evidence (public experiment path under payank-recover/experiments) | Known role |
|---|---|---|
| LOTUSDIS | wordseg-t52-broad-teacher/README.md; wordseg-t56-real-teacher/source-aggregate.json; wordseg-t63-clean-expansion/README.md; WORDSEG_T234_T237_ORDINAL_PACKED_REPORT.md | T52 raw pool; T56 source count 120 across train/held; T63 added 280 raw, combined train/fit/held. Prior pseudolabel/held lineage; T347 must **not** claim family-new, quarantine absent reconstruction of exact old held raw and prospective approval. |
| MASSIVE | same T52/T56/T63 metadata | T56 120; T63 220, historical mixed train/held. |
| OASST/OASST2 (OpenAssistant) | same T52/T56/T63 metadata | T56 40; T63 15, historical mixed train/held; license chain not assumed fresh. |
| Tatoeba | T52/T56/T63, WORDSEG_T157_T163_STUDY.md | Prior mixed training/fit/held, multiple later cohorts T329/T333; T56 120, T63 200, T157 328 selected. |
| Wikipedia / Wikimedia | wordseg-v3/README.md, wordseg-v4/README.md, wordseg-v5-clean/README.md, T52/T63, WORDSEG_T157_T163_STUDY.md | Historical weak training, later own expert labels and independent cohorts; T63 480 Wiki clauses, T157 551 selected. |
| Wisesight | WORDSEG_T157_T163_STUDY.md; WORDSEG_T164_T170_STUDY.md; wordseg-t164-social-raw/source-aggregate.json | T159 human external held, T164 raw social train/held; later T329/T333/T343. Entire source family used, historical coverage incomplete. |
| ThaiTrees | WORDSEG_T171_T172_T181_STUDY.md; WORDSEG_T176_T180_STUDY.md; WORDSEG_T199_T200_T206_REPORT.md; T234 report | Evaluation-only T172/T178/T200, retired; four registers. |
| Wongnai corpus | wordseg-t187-human-reserve-sourcing/README.md; T234 report | T187 500 human-judged search queries; entire 9,932-query source permanently excluded from training. Review archive is a related source family, not proven independently novel. |
| React Thai docs | wordseg-t186-new-natural/README.md | 102 raw training candidates, 97 retained; docs CC BY4.0. |
| Poonlap Thai Linux book | wordseg-t190-technical-reserve/README.md | T190 independent technical reserve, permanently retired (131 raw), MIT. |
| SCB-MT-EN-TH / Taskmaster-1 professional Thai translations | WORDSEG_T194_T197_REPORT.md; WORDSEG_T199_T200_T206_REPORT.md | T194 training 216 distinct dialogs; T199 retired held 176. SCB other subcorpora have broad lineage uncertainty. |
| Thai Wikivoyage Incubator | WORDSEG_T194_T197_REPORT.md | T195 retired held travel prose, 144 excerpts/76 docs. |
| Thai Wiktionary / Kaikki/Wiktextract | wordseg-v5-clean/README.md; wordseg-v6-clean/README.md; wordseg-v9/README.md | Headword/lexical and written morphology cues, authored template sources; not raw general prose. |
| TALPCo | wordseg-v5-clean/README.md | Human meaningful-unit auxiliary morpheme source, earlier weak word head; CC BY4.0. |
| OpenThai-NER-Corpus | wordseg-v3/README.md; wordseg-v4/README.md | AI-synthetic NER source 4,904 filtered earlier; not same as official benchmark but no claim of new family. |
| VISTEC TRAIN | WORDSEG_T213_T217_TRANSFER_HARDNESS_REPORT.md; WORDSEG_T218_T223_CURRICULUM_LABEL_AUDIT_REPORT.md; WORDSEG_T252_T257_REDUNDANCY_PROVENANCE_REPORT.md | External pinned train-only LONG supervision attempts; later T311 and related train-source audits. TEST excluded; not source-new. |
| ThaiNER/ThaiGov/Blognone | wordseg-v3/README.md; wordseg-t186-new-natural/README.md; T234 report | Whole ThaiNER family rejected after old exact overlap with BEST; Blognone historically included in ThaiNER, rejected as new; ThaiGov family prior/rejected. |
| LST20/Blackboard/TNHC/thtb/Thai Discourse Treebank | wordseg-v5-clean/README.md | Explicit rejected sources (commercial conditions, unavailable/unverified license, provenance tied to official benchmarks). Do not assume permissible independence. |
| PRD agricultural government news / parliament | T234 report | Considered, not approved: source-specific license, HTTP500 on PRD; transcript license not established. No retry/evasion. |
| OpenThai benchmark and benchmark-derived/related corpora | all reports; T50 teacher lineage caveat | Permanently eval-only; no tuning/training. Never use BEST/ORCHID/TUD/PUD/Wisesight-160/VISTEC test/Khammoon references for data. |

## Later local provenance already known to root (context, not a claim from public repo)
- T305 AOSP Thai localization Apache2 source used T309 train-only; T305 Thai TCI formal CC BY journals used T313, Wikibooks 4 revisions only 8 clean then rate-limited; World Bank PDF text layer rejected. Avoid source families, no reuse of 429.
- T294 legal/statutory and ThaiGov-like materials already used in retired diagnostic according to root; no legal or ThaiGov.
- T329/T333 new Wiki/Tatoeba/Wisesight train and hold; T335 held retired.
- T343 Common Voice approved-only held, plus Wiki/Wisesight; whole CV family evaluation-only excluded, no training. T343 held retired.
- T347 LOTUSDIS raw tranche has source-family historical overlap confirmed above, irrespective of local raw near guard and training-only split. Do not annotate/train as though family-new.

## New candidate (one publisher examined)
GreenNews, environmental newsroom under Thai environmental journalists' group / Thai Journalists Association. Primary homepage https://greennews.agency/ and individual article https://greennews.agency/?p=27532 show a Creative Commons Attribution (CC BY) footer with explicit re-copy/adapt/distribute/commercial permission conditioned on credit. License version/link not yet directly verified. Original newsroom prose only would need author/page/date and exact text provenance; article examples include third-party company quotes/photos that must not be included. No GreenNews/greennews.agency occurrence in the 317 tracked public metadata files scanned, but prior broad news corpora could contain it, so parent sealed raw veto would remain essential.

Access attempt: both direct https://greennews.agency/robots.txt and https://greennews.agency/ returned HTTP 503; no raw corpus acquired, no alternate host/cache, retries, or circumvention attempted. Stop here; no new source tranche approved. This is a promising primary-license candidate, not an acquired corpus.
