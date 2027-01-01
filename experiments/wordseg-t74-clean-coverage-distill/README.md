# T74 — clean-room v4 compact distillation
T73 clean 4,133 train corpus, exact-zero 2bit distillation, same architecture as T70. Best per size on fit before official all 40,073:
- 45,949 B 74.6918 Word F1 /87.5342 boundary
- **95,103 B 78.1171 /89.4210** (T70 77.9492)
- 291,710 B 77.8821 /89.3427
95 KB new held T71 names category73.5→76.7 vs T70; compound85.7→83.4. Strict unseen test 37 spans: T57 14/37, T70/T74 95KB13/37, T74 291KB14/37; long unseen 95KB4/20→5/20. Descriptive small-sample, no raw OOV examples. Matched warm speed T57 19.590ms, T70-95K17.780ms, T74-95K22.182ms (timings noisy; no claim robust speed gain). T57 current overall practical champion. No promotion/main/Pages changes. Source/aggregates and frozen small candidates only.
