# Payank own teacher dataset — T54
Goal: independently authored Thai word segmentation data, no third-party teacher. Same texts annotated using two explicit conventions, not automatically called "OpenThai gold".

- Short: ordinary lexical units, established lexicalized compounds and personal/place spellings; productive syntactic phrases split. Ambiguous compounds annotated with context, otherwise flagged uncertain. Do not mechanically break Pali/Sanskrit or transliterations into syllables.
- Long: coarser meaningful names/technical terms/lexical collocations only. Never arbitrary clause merges, never cross whitespace; all long cuts must also be short cuts. Identical annotations permitted.
- Keep news/chat style balanced; crossed lexical families between both styles where possible. Some genuinely contextual pairs may have different short decisions. Do not repeatedly substitute a name into one template.
- Write original examples only. Benchmark/test text and labels are not shown to authors. Central auditor may read test text solely to exclude overlap; never use test labels for construction or tuning.
- Freeze family-based train/fit/held assignment before evaluation; quarantine uncertainty, malformed rows, conflicting duplicates, illegal cuts. Record all reasons. Keep new held data out of training, and leave previous official benchmarks as post-freeze diagnostics.
- Teacher-generated annotations are not independent human gold. Blind re-label an audit sample before exposing original labels; record disagreement and resolve explicitly or quarantine. No claim of quality based solely on mechanical validation.
- Private corpus only. Public branch receives aggregate statistics, reproducible code, own weights if useful, no text or raw annotations.
