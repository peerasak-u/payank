# T305 formal prose source investigation (training-only)

**Recommended gated candidate:** 46 contextual Thai excerpts from 14 separately authored academic articles in three TCI-hosted journals (education 25, UBU public policy 10, CMU law/economics 11). Article-specific copyright sections expressly link to CC BY 4.0 International and allow reuse with attribution. The manifest records the exact public article URLs, authors, publication date metadata where available, and public HTML checksums. Their abstracts are more formal than Android UI strings, but are not representative of every encyclopedia or prose genre. No human word-gold supplied, no model results used.

Filtering: only HTML abstract prose, excluding layout/figure/reference-heavy material, extract contiguous contextual excerpts with exact source whitespace at whitespace boundaries. Manual source-text QC excludes clearly truncated words, incomplete counts or dangling introduction, damaged orthography and broken identifiers. Some passages are coherent sub-paragraph excerpts, not standalone complete sentences. All checked against 11,412 distinct normalized training/prior-authored/AOSP raw texts, with exact and near-duplicate prevention plus article/family caps. No official benchmark raw or labels, retired evaluation data, or benchmark results accessed. 46-row blind annotation batch is frozen independently of reviewer output. Annotation consensus and grouped dev transfer tests are required before training a model for release.

Other candidates deliberately NOT used:
- Four exact Thai Wikibooks revisions in astronomy and chemistry (site CC BY-SA 4.0), only eight clean excerpts after manual QC. Wikimedia API returned HTTP 429 and further requests were stopped. Insufficient breadth, page-level provenance and share-alike review still required.
- Three World Bank Thai PDF overviews under CC BY 3.0 IGO: rejected all raw output because extraction produced replacement characters, duplicated vowels and incorrect combining-sign ordering. Do not auto-repair these as supposed clean training data.
- Additional Thai journals with CC BY-NC-ND, CC BY-NC, unspecified or article-specific license link unconfirmed: rejected. A searchable title or general open-access label is not sufficient.

No raw text, labels, private row identifiers or hashes, source HTML, prediction rows, or model weights in this public-safe report.
