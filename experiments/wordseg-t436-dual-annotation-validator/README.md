# T436 reusable dual T240 structural annotation QA

Dependency-free Node ESM, engineering only. Reuse existing T240 semantics, not per-cohort private source scripts. Survey found T309/T406 and similar consensus scripts tied to data paths, source-specific masking/feature matrices/provenance; T431 external manifest validator trusts semantic reviewer flags; T426 post-scoring arithmetic receipt. Neither is this reusable dual-label check.

Use the caller's independently frozen private manifest and exact raw pack, separate confidential reviewer outputs, with `validateDualAnnotations(manifest,rawRows,reviewRows)` per SCHEMA.md. `textDigest(text)` helps prepare private immutable raw identity; prepare before reviewer assignment, verify upstream file/role/license/overlap without this tool. Only reviewer packs `{id,text}` shared independently, never manifest/keys or other's labels. The validator verifies membership/assignment uniqueness, exact Unicode/UTF16 reconstruction (reject lone surrogates), full whitespace runs, Intl.Segmenter EGC, Thai preposed/combining safe cuts, LONG subset SHORT, sorted actual uncertainty/learnable positions, both high exact full rows, separate TRAIN vs EVAL roles. Role/exact overlap/reviewer independence and native learnable positions are independently attested, not inferred from model or checked against source licenses/human authority.

The return contains **aggregate only safe for root review** and privateResults to caller/private storage. Never print/stringify privateResults publicly. Valid structural inventory can contain quarantines; structural ready is not authorization to fit/score. Strict EVAL and strict TRAIN collections disjoint; EVAL no partial. TRAIN optional separately approved partial policy only, conservative union of localized uncertainty/disagreement with nearest legal native gap(s) + ±1 adjacent masking, fixed >=8 and >=60% eligible retained, unmasked exact joint S/L consensus. Partial private records contain trusted position labels and mask but no full token arrays, no preference between reviewers, never infer masked join or strict whole row. Invalid/malformed/unlocalized or low coverage quarantine, no normalization or correction. No native model code, no scoring. Intl Unicode/ICU version provided for audit; actual label correctness and human independence cannot be proved by any structural validator.

Example usage (private caller):
```js
import {validateDualAnnotations} from './validator.mjs';
const result = validateDualAnnotations(frozenManifest, rawRows, submittedReviews);
// stdout/logs, if authorized: result.aggregate only.
// result.privateResults is restricted and never automatically saved or published.
```

Run `node test.mjs`: 64 invented non-T433 fixtures, 9 successful cases and 55 rejection/quarantine cases; all pass. Covers exact S/L full consensus, TRAIN/EVAL firewall, tie and off-grid partial masking, union offsets, low support, Unicode/surrogate/non-normalized/whitespace/EGC and Thai safety, malformed/duplicate/missing inventory, metadata rejection, independent assignment identities. No real rows or label files consulted or generated, no source acquisition/contact. T431 can use independently verified summary from actual future caller, but this infrastructure alone is not dataset eligibility, accuracy, or release evidence.
