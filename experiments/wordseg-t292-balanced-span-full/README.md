# T292: balanced span hardness full candidate

Frozen transfer of T289 fixed balanced span objective to restored exact v13 training data (10,698 rows, 324,916 trusted positions). T289 reused own-source grouped OOF showed raw-substring-OOV long recall +1.780/+4.500 pp and strict Word F1 +0.041/+0.221 pp vs T278 weighted nested distillation, both seeds positive. This is an internal diagnostic, not an external benchmark result.

Full training uses exactly 20,019 sampled spans without replacement, partitioned 3,337/3,337/3,336 length 1–2 / 3–4 / 5–6 and 10,009 long >=7. 97,558 trusted gap occurrences (30,460 positive, 67,098 negative). Identical T280 weighted full distillation targets; added identical .5 dynamic smooth-max span objective; no dictionary, runtime, threshold or feature changes. Empty-span trainer reproduces T280 seed6101 exact all epochs.

Frozen deployment candidate **seed6101**, stored package **86,905 bytes** including 77,519B rANS weights and identical runtime/abbreviation head. Replicate seed7103 87,108B. Manifest SHA256 147cf828c7a1a894201bfc92c74abc706134a3342634aba88efe6e7d1dbf9584. Raw seed6101 checkpoint SHA256 340d361db16e16374fe5f7507748308e7e187c645ef4b2c7304eea327caf7a95. Both seeds decode all 1,048,576 weights exactly; 10,698 raw own training tokenizations, 329,189 legal score arithmetic checks and 504,093 full logits per model all exact parity. This is artifact integrity, not accuracy measurement.

Paired warm serial CPU4, same 100 raw texts / 4,698 UTF16 as T280, 4 warmups/9 rounds: median T280→T292 15.54→16.34 ms (seed6101), 15.36→17.21 ms (7103), paired median delta +1.31/−0.38 ms. Tail and paired results mixed/noisy; no speed improvement claimed. Model still not independently scored; no official F1 or Pages promotion.

Raw source and sampled indices, six-file packages for both seeds, and exact empty control retained in private archive; release package frozen and manifest verifies. Only reviewed code/aggregate results and chosen model package authorized for public repo.
