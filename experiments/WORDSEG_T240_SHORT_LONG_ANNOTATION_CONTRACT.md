# Payank prospective SHORT / LONG annotation contract

**Purpose.** Two consistent, dictionary-free annotation views of modern Thai in context.
SHORT (S) is the finer lexical analysis; LONG (L) is the conservative coarser
lexical-unit analysis. Neither is syllable segmentation or arbitrary phrase
chunking. This is a prospective contract for new authored training material,
not a declaration that every historical corpus uses it or permission to
retroactively relabel evaluation gold.

For each unchanged text, return both token arrays and a confidence label.
A boundary in L must also be a boundary in S. L may remove S cuts, never add
new ones. The prospective internal contract includes newly authored illustrations; the public version omits annotated examples.

## Decision order

| Rule | Observable test and annotation | Quarantine when |
|---|---|---|
| **1. Preserve the surface** | Reconstruct exact Unicode with both token arrays. Every cut is an internal grapheme boundary and never before a Thai combining mark or directly after an unattached preposed Thai vowel. Keep original spelling, digits, marks, punctuation, and casing. Whitespace runs are standalone tokens, never part of a surrounding token. | The source is malformed, a safe boundary is unclear, or reconstruction/Unicode checks fail. Do not normalize or silently correct. |
| **2. Ordinary syntax** | If constituents are separately modified, negated, quantified or freely replaced in this context, and the whole is just a grammatical phrase, split in S **and** L. Frequency of adjacency alone is not evidence of wordhood. | More than one plausible syntactic parse changes the cuts, and context does not resolve it. |
| **3. Productive ordinary compounds** | In S, separate independently meaningful lexical constituents if their usual meanings remain recoverable and the construction is productive (parallel substitutions yield similar named types). In L, merge only the bounded compound if it names a conventional object, role, property or domain concept as a unit, rather than merely describing the current event. Keep external modifiers/arguments separate. | It is genuinely unclear whether the context denotes an established compound or an ordinary phrase, or where the compound ends. Do not force a memorized whole-word label. |
| **4. Lexicalized units** | Join in both S/L if the expression is a conventional lexical item with an opaque, shifted or strongly fixed meaning, or its internal apparent pieces are not independent words in this sense. Stable idiomatic/technical units may be indivisible even when their etymology is compositional. Do not split by syllable, number of consonants, or historical roots. | Both a compositional reading and a lexicalized reading are plausible in context, or the apparent morphemes are not identifiable. |
| **5. Names and transliterations** | Identify the referent using local syntactic cues (title, place relation, quoted mention). Keep a contiguous given name, surname, place name, or transliterated lexical unit in S/L; split independent titles, descriptive words, and distinct name fields. Distinct whitespace-separated components remain separate. Foreign origin or unusual spelling is evidence, not a boundary rule. | A name has ambiguous extent, spelling makes component identity unreliable, or it could equally be ordinary words. Never invent pronunciation, etymology or unseen entity knowledge. |
| **6. Function and auxiliary words** | Split active auxiliaries, negators, aspect markers, particles, conjunctions and prepositions from their complements in both views. Keep conventional lexical connectors when they operate as one fixed grammatical unit and do not admit independent syntactic manipulation in context. Do not collapse a sentence merely because its particles recur together. | Function-word status and fixed-unit reading cannot be distinguished from context. |
| **7. Productive nominalization and derivation** | A productive nominalizing head such as การ/ความ stays separate in S from a recoverable following action/property. In L join only a conventional named activity or concept; for an ad-hoc nominalized phrase preserve the S cuts. A genuinely lexicalized derived word whose meaning is not simply the productive construction stays intact in both. Apply the same tests to role-building prefixes; do not split merely because a substring resembles a prefix. | The prefix could be an actual independent lexical item, a productive head, or a fossilized part, with no clear interpretation. |
| **8. Mixed script, numbers, signs** | Keep an internally coherent Latin word, alphanumeric identifier, decimal/date/time/number shape or explicit abbreviation as one unit in both, but split adjacent Thai and Latin/number runs unless a documented closed orthographic unit requires otherwise. An attached measurement unit is separate from its number when the context expresses a quantity; keep digits inside an identifier when they are part of its name rather than a measured quantity. Standalone punctuation is separate; repeat mark ๆ is a separate token. An attached conventional termination mark (e.g. ฯ) may be part of the abbreviated lexical unit. Dotted abbreviations are shape/context decisions, not a list of known words: recognize tightly grouped initials with credible start/whitespace boundary; separate a prose-final period unless evidence supports abbreviation. Avoid joining across spaces. | A dot might be sentence punctuation or abbreviation, a numeric span has conflicting interpretations, or unspaced mixed-script text is not interpretable. Do not invent the expansion of an abbreviation. |

## Reviewer output and acceptance

- Output `{reviewId, shortTokens, longTokens, confidence, uncertaintyPositions}`.
  Confidence is `high` or `uncertain`. Offsets are **UTF-16 code units**, unique,
  strictly internal and at grapheme boundaries. For an actual ambiguity,
  mark the possible disputed cut(s), not a word ID or endpoint. High confidence
  requires no uncertainty positions.
- Validate exact reconstruction, nonempty tokens, standalone whitespace,
  grapheme-safe and Thai-safe boundaries, and L-boundary subset of S. A bad
  uncertainty offset is invalid; do not clip or infer it. Unlocalized
  uncertainty is quarantined entirely.
- New synthetic cohorts: two independent reviewers, blind to model results and
  one another. Strict acceptance requires two high-confidence exact S/L
  decisions; unresolved or inconsistent rows are quarantined rather than
  forced into the dataset. If a separately preregistered partial-label policy
  exists, mask the localized disputed cuts and disclose coverage; never
  manufacture a strict label.
- Authors supply natural full context rather than word lists, unnatural
  repetition, random syllable sequences, or near duplicates. Check source,
  family, raw overlap and train/eval separation before training. Do not teach
  individual words solely to pass a benchmark.
- New annotation conventions are versioned and frozen before cohort creation.
  Keep prior evaluation gold unchanged even where its convention differs.
  Agreement among AI reviewers is not independent human gold.
