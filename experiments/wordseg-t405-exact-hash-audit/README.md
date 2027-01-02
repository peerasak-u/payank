# T405 — exact final-mixer collision identifiability, stop

Preregistered before feature replay (SHA256 `8d24437867d4185722a67871a38f15322713f94b8b41be7e9f40e0863b11c0d1`). Prior T128 split namespace banks, T201 signed hashing, T202 compressed override, T211 gradient cancellation and T310 width increases are distinct. This audit tests actual whole additive representation equality, not bucket overlap or a fitted model.

Exact original train-only v13 replay: 10,698 rows, 324,916 trusted legal Thai positions, 9,445 root groups with trusted positions. All 13,321,556 original 41-column feature indices, S/L labels, row/fold order and counts match. T342 uses first 31 slots. Instrumented each final mixer call before the 20-bit mask, retaining multiplicity in sorted exact additive signatures. Original inputs are `(uint32 v, namespace, relative slot p)`; distinct tuples represented by ephemeral audit-only IDs, never deployed. Compared exact byte multisets, no digest collision, verified nested partition refinement.

| Exact representation | distinct signatures | mixed-label classes | unavoidable occurrence disagreements | root-balanced gap conflict |
|---|---:|---:|---:|---:|
|20-bit final hash|255,013|272|400 (0.123109%)|0.110962%|
|32-bit mixer|255,013|272|400 (0.123109%)|0.110962%|
|Exact final-mixer input tuples|255,013|272|400 (0.123109%)|0.110962%|

There is **zero** final-mixer avoidable exact complete-vector conflict, zero impacted cross-root groups, zero opposite-label pairs that can be separated by distinct pre-final tuple signatures. Many bucket collisions nevertheless exist: 1,693,554 exact tuple IDs map to 839,816 occupied 20-bit buckets; 503,078 buckets shared by >1 tuple, 484,949 cross-namespace buckets. Full32 mixer has 1,693,300 unique outputs. None of these aliases made the entire observed active signature equal for distinct tuples.

Fixed gate (≥0.1pp root-balanced mass, ≥100 affected roots, source diversity) fails emphatically. Do not allocate fresh hash partitions, fit, widen, or add dictionary based on this result. Remaining 272 conflicts already exist at the mixer inputs. They may reflect upstream 13–15-bit syllable/local feature compression, arithmetic combination loss, bounded context, label disagreement, or genuinely indistinguishable local evidence. This audit does not discriminate among these causes. Also it does not rule out linear additive parameter interference without exact whole vector equality; T211 targeted cancellation and T310 wider-capacity experiments already found weak or negative evidence, so do not imply all hashing is harmless. No scores or predictions, no official/retired/evaluation-only data, no estimates of actual model false cuts, no training, no publication. Root/source IDs and per-tuple data remain private.

Reproduce from own recovered training matrix: `node extract.mjs; python audit.py`. Public-safe files: this README, prereg.json, extraction and audit scripts, extract-aggregate.json and result-aggregate.json. Do not release arrays, source lists, source-root mappings or authored material.
