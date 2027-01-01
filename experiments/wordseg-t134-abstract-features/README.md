# T134: abstract orthographic feature reallocation

Predeclared in freeze-config.json. Four of ten disabled literal bilateral pair slots replaced with coarse spelling-class features. First 31 features, hard-S training rows and QAT protocol unchanged. Six remaining slots inactive; no dictionary or new word-ID features. All raw train and trusted matrix parity exact. No held or official dataset evaluated, no publish.

Fit objective (same frozen fit 785 texts): T130 90.0787%; abstract base ep4 90.3182% (+0.2395 percentage points, old +0.5607, fresh -0.0816). Regular trimmed rANS package 68,065 B, over 67,725 cap by 340 B. Extra semantics-preserving FRAMES property whitespace compaction yields 67,703 B; identical transformation on control yields 67,363 B (equal-format delta +340 B). Weight bytes unchanged, full fit and raw-train parity exact. Original trimming-only budget winner sparse ep4 is 90.0548% / 65,027 B (-0.0239 pp). Unrestricted winner sparse ep8 90.3941% /72,510 B.

Candidate: source-compact/T134-zeroBase-ep4. Control: source-compact/T130-control. See freeze-config.json, analysis-aggregate.json, packed-parity-aggregate.json, source-compact-aggregate.json, source-compact-parity.json, source-compact-train-parity.json. Raw training and matrix are private. No speed claim.
