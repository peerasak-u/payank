# T449 — compact 16-pass duration, full eligible historical FIT package feasibility
One fixed full eligible T446 scope (not full original corpus) 1,821 rows / 1,610 roots / 55,243 hard S positions, exact original 41 features/labels/marks and prior cert/diagnostic-root veto. Two independent seeds from zero, original b20 31-active 3-bit QAT hard S objective, per-class T277 weight mass, identical native threshold/decoder; saved exact 4 and 16 pass checkpoints. No T447/T448 source access or official/retired score, no training on held source. This does not reproduce T446's cross-fit score on a full candidate.

| Seed | C4 stored bytes | C16 stored bytes | C4 100-text median ms | C16 100-text median ms |
|---|---:|---:|---:|---:|
|6101|47,450|96,450|16.3225|15.7835|
|7103|47,449|96,341|17.1477|16.3224|

Actual rANS decode round-trip at all 1,048,576 weights per package, 7,284 exact packed/direct token parity checks over all 1,821 eligible raw rows; same native runtime. Warm CPU sample of 100 fixed own raw rows, 5 warmups / 15 rotating runs, excludes model load. Both 16-pass packages below 100,000B preferred target, but ~2x C4 compressed size and close to cap even with this much smaller training scope. Not a claim about full production package, device speed, generalization, or official F1. T446 internal benefit cannot be transferred to these models until fresh external evaluation; T447/T448 source quality gates failed, no such score attempted. Preserve exact checkpoints privately and code/size/speed aggregates publicly; no package/weights in public repo and no Pages/main mutation.
