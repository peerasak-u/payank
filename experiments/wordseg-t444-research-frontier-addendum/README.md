# T444 — research frontier addendum (2027-01-02)

This updates the T430 decision record with T431–443. No new fit, scoring, corpus access, deployment, or outreach in this record. Goal remains >81% equal-set Word F1 on the exact seven pinned OpenThai datasets, 85% aspirational, fast dictionary-free model preferably ≤100,000 stored bytes. Wrong boundaries must be corrected and independently verified before another official score.

## Verified product status

- Live GitHub Pages: T131, 42,587 bytes, 79.5136% Word F1. The gh-pages index still displays 42.6 KB / 79.51%.
- Latest measured modern candidate on those seven sets: T340, 84,435 bytes, 79.610518% Word F1 / 90.243522% Boundary F1; not released. This is +0.0969 percentage points over T131 and below the target.
- No official run since T340. T345 and T361 are frozen, not eligible for official scoring or deployment. T361 has an independently observed unsupported dotted-initial merge, so its internal gains cannot substitute for correction.
- T335/T343 remain the strongest separately held natural-source signal: matched diverse reviewed natural additions improved Word F1 roughly 1–1.6 pp across both reference sets. This is not an official benchmark gain or proof a full candidate improved.

## What the late experiments established

| Experiment | Result and interpretation |
|---|---|
| T433 paired authored corpus | 96 rows / 48 pairs all pass native geometry; 13 repeated long token types implicate 22 pairs, leaving 26; fails prereview diversity floor 32. |
| T434 preallocated lexical initial partitions | Zero duplicate long types across new authors (compared with 13 before); however 27/48 pairs match long tokens from all earlier T433 candidates and only 17 survive all gates. The partition removes within-batch convergence but does not ensure across-batch novelty. No blind review or fit in either T433/T434. Retire this synthetic line. |
| T440 exact same-label feature repetition weighting | FIT 68,279 trusted gaps, 7,329 pure duplicate excess (10.73%), 6,613 cross-root. Fixed policy reduces repeated-pattern weight mass by 37.45%; matched controls preserve label-class mass, mixed-label weights, order, update count, and exact weight histograms within root/class/long-mark strata. D/U/S diagnostic Word F1 85.95506 / 86.13204 / 85.22909%; S−D −0.72597 pp, CI [−1.39992,−0.04401]; S−U −0.90296 pp, CI [−1.57052,−0.22126]. S short recall 90.64565% versus D 93.13676%, S−D missed cuts +73. Repeated boundary patterns are not all expendable; this specific downweighting harms short segmentation. Reject. U vs D is descriptive only. These are non-independent prior-source diagnostics, not official scores. |
| T441 clause stitching concept | Safe joins at native run boundaries do not change contextual features; changing features near an interior seam cannot establish invariant labels from existing word-boundary supervision. No fit. |
| T442 protected short-word density variant | Not tested: after excluding the T440 assigned diagnostic roots from the 2,475 available roots, at most 1,984 remain even before T429 exclusion; frozen nonoverlap support requires at least 2,100 (1,800 FIT and 300 strict diagnostic). Do not lower the gate or reuse scored roots. |

## No-contact acquisition status

The owner has chosen not to contact corpus custodians now. The permission route in T438 remains information only; no correspondence was sent. Do not use a presumed licence from a package or site footer.

- T439 historical Project Gutenberg Thailand inventory: no confirmed original Thai prose in completed catalogue; four unfinished Thai titles upper-bound four roots / twelve excerpts, below the predeclared 50 roots / 150 excerpts. Prior Vajirayana/TNHC family remains unavailable for new independent use.
- T443 KUKR: all four rendered exact item pages display explicit NC-ND 4.0 item access-rights URLs conflicting with adjacent CC BY 4.0 wording. Zero confirmed eligible items; no bodies or PDFs fetched. Do not choose the permissive interpretation or enumerate content without clear rights.
- Other source blockers remain in T418, T420–424, T432 and T437. These are unverified eligibility/capacity results, not proof that no suitable original Thai corpus exists.
- Keep independent A/B external sets separate from new TRAIN sources. T419 requires each set ≥600 raw, ≥3 independent publisher domains, ≥400 strict dual-agreed rows and ≥150 independent roots, with per-domain support and separate fresh wrong-merge controls. A targeted single-domain TRAIN pilot may be useful only under separately frozen source-rights, nonoverlap and capacity checks; it cannot act as external certification.

## Practical next decision

The evidence supports collecting **distinct licensed original prose**, not generating another batch of the same long lexical items, downweighting every repeated feature, increasing model size, or replaying retired evaluation rows. Before any future acquisition, establish exact per-item licence, original text provenance, stable document roots and reserved-family disjointness; choose TRAIN or evaluation role permanently. Use T431 to check prospective manifest quotas, T436 to validate dual SHORT/LONG labels and keep strict EVAL separate from localized masked TRAIN, and T426 to record exact private additive whole-block counts for a future authorized scorer. Their invented-fixture tests passed (77, 64, 35), but they cannot certify underlying rights or linguistic truth.

Only after genuinely new source support, blind reviewer calibration and independent wrong-merge correction should any candidate enter the exact pinned official scorer. Current target is unresolved. Keep the validated live model; all research progress remains preserved on the experimental branch and exact eligible checkpoint archives are separate/private.
