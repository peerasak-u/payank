# T311 — VISTEC-TP-TH-2021 train-only source cohort

## Source and licensing

Primary data owners' OSKut repository, exact commit [be9e16ac2dc94e2a4bdae562347cc8ecb38ae125](https://github.com/mrpeerat/OSKut/tree/be9e16ac2dc94e2a4bdae562347cc8ecb38ae125/VISTEC-TP-TH-2021), not a redistribution. The dataset-specific README identifies Twitter text samples annotated by linguists and its own license is [CC BY-SA 3.0 Unported](https://github.com/mrpeerat/OSKut/blob/be9e16ac2dc94e2a4bdae562347cc8ecb38ae125/VISTEC-TP-TH-2021/LICENSE.md). Cite Limkonchotiwat et al., [Handling Cross- and Out-of-Domain Samples in Thai Word Segmentation](https://aclanthology.org/2021.findings-acl.86/), Findings ACL-IJCNLP 2021. Source README describes annotation following LST20 plus internet/loanword/misspelling guidance. The source label convention is treated as a **LONG proxy**, not guaranteed gold SHORT. Keep raw, labels, derived data, reports with private row IDs/hashes and any future derivative weights private unless attribution/share-alike and all source constraints are properly addressed. This is not a legal determination about model weights.

Direct download of original **train** raw (30,521,541 bytes) and preprocessed (39,409,213 bytes) files only. Each Git blob SHA-1 matches primary API listing; local SHA-256 pins and exact source URLs are in source-manifest.json. Both train files contain 40,000 lines; stripping annotation markup and joining pipe-delimited source tokens reproduces the original raw text in all 40,000 aligned line pairs. Source preprocessing notebook shows matching random-state 42 train/test splits, applied separately to raw and annotated lists. No combined CSV or test content was downloaded/opened. One full original train line forms the document unit; original tweet IDs unavailable in these two TXT files.

## Fixed raw-only cohort

Four predeclared normalized raw length strata, 400 full unique source lines each (1,600 total). Deterministic SHA-256 ranking independent of source labels or scores; raw quality gate minimum 30 normalized length and at least 60% Thai script. Actual selected normalized length 201–289 (mean 262.05), consistent with dataset's long social-media sampling. Normalization NFC + casefold + alphanumeric/combining marks. Prior v13 and available recent source/authored raw references (11,573 normalized unique strings) and selected rows veto exact and near duplicates: containment with length ratio >=.6, 5-gram Jaccard >=.8, or smaller 5-gram overlap >=.95 with ratio >=.6. Two near-cohort rows rejected; no selected pair known identical or near by these rules. Some lost historical external authored references cannot be recovered, and normalization is not proof of semantic uniqueness. No benchmark or model scores consulted.

The private raw cohort and corresponding human LONG labels are separate files; freeze produced before labels are exported. All 1,600 label arrays reproduce the source raw text losslessly; 128,358 source tokens (108,823 non-whitespace). No official test content touched by this agent. **Root's sealed independent raw-only official-overlap veto is still required** before any use, because earlier audits found some duplicate surfaces across original source partitions. Training not performed. Source provenance is a train/test split fact, not a zero-content-overlap claim. No label/weight/model promotion.

## Files

- cohort-raw-private.jsonl: Frozen raw-only cohort, source row index, IDs and provenance.
- cohort-long-private.jsonl: Matching IDs, original human source LONG proxy token arrays. Private.
- cohort-freeze-private.sha256: Exact raw freeze hash.
- source-manifest.json: Exact upstream references/hash verification and license.
- selection-aggregate.json: Selection/filter aggregate and private artifact hashes.
- prereg.json, select.py: Reproducible selection plan and code.
- train-*-private.txt: Exact primary source train raw/annotation files, retained privately.
