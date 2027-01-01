# T68 — clean-room quantization that preserves zero
T66 own clean-only 2,965-row float teachers, exact-zero 4-level packed codebook learned using *observed training features only* and no external teacher/legacy labels. Unobserved coefficients map to zero. Variable-size 41-feature coordinate distillation, teacher-only and small supervised blend; selected by independent fit, then frozen. 
- 45,948 B: 74.6147 Word F1 /87.4219 boundary
- **95,101 B: 77.3291 /88.9889** (selected clean-b18-mix-ep0)
- 291,708 B: 77.2867 /89.0324
These are post-freeze OpenThai all 40,073; 95 KB compares favorably with previous 1.078 MB clean float76.8689, not the current T57 baseline80.2304. Exact-zero codebook already strong; more coordinate epochs did not always improve fit. Retain compact models as candidates and source. No inference dictionary or external teacher, no main/Pages change.
