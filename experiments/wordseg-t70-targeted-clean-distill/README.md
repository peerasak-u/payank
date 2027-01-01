# T70 — targeted dataset growth and tiny clean distillation
Exact-zero 2-bit distillation from T69 own clean-only float teachers, no original weak labels/dictionary or external teacher. Fit-selected per hash size; official post-freeze:
- **45,948 B 75.5394 Word F1** (T68 74.6147); boundary88.0311.
- **95,102 B 77.9492 Word F1** (T68 77.3291); boundary89.3617.
- 291,708 B 76.8322 Word F1, boundary88.7991. Larger not necessarily better.
Matched CPU 100 sentences: T57 21.394 ms, T70-46K20.016, T70-95K18.934. Current practical compact champion T57 still 80.2304 at291,709 B; no Pages/main change.
Post-freeze T67 new targeted held: 95KB terse F1 T68 85.4→T70 93.8, mixed unchanged96.1, compound81.2→81.5, longloan87.0→87.1. Strict unseen spans absent from both old and clean train only18: T57 6/18, T68/T70 95KB4/18, T70 291KB8/18 (3/5 long). Descriptive small-sample OOV, no exact words or held text published. Dataset quality and coverage help tiny models, no claim of universal gain. Source/aggregate and frozen compact own packages.
