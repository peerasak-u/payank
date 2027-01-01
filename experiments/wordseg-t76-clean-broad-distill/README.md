# T76 — broad clean corpus exact-zero distillation
T75 teacher labels from 5,318 clean train rows. Fit-selected exact-zero 2-bit:
- 45,946 B 75.7576 Word F1 /88.0825 boundary, best clean 46KB to date.
- 95,100 B 76.9944 /88.8621, below T74 78.1171.
- 291,706 B 76.8563 /88.7854.
Matched CPU100 sentences T57 17.938ms, T74 95K18.386, T76 46K17.789. Broader corpus improves older independent held in float but packed official at 95KB regresses; don't promote. No external/legacy labels.
