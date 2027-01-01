# T294 supplemental natural Thai evaluation

Prospectively selected after the exact T131/T280/T292 model packages were frozen, but the source documents predate that freeze. Five registers: 20 statutory/legal, 20 ILO labor, 20 Culture Ministry tourism, 9 technical across independent project families, 20 scholarly (two publishers). All 89 distinct document-family excerpts passed raw exact/near/family overlap checks against recovered train, known own authored data and official RAW only, and two independent blind reviews per register. Unknown historical exposure cannot be ruled out (especially missing old training suffix). No model feedback in source selection or annotation, no benchmark gold used. The two reviewers' SHORT word agreement is ~93–95% F1 per register; no fully agreed high-confidence entire-row sensitivity set. Report both SHORT references, not one favorable result.

| frozen model | Word F1 macro A | Word F1 macro B | Boundary macro A | Boundary macro B |
|---|---:|---:|---:|---:|
| T131 | 82.810 | 83.503 | 92.447 | 92.702 |
| T280 | 83.598 | 83.559 | 92.785 | 92.751 |
| T292 | 83.402 | 83.179 | 92.659 | 92.524 |

These are descriptive equal-register macro averages of the **supplemental dataset**, not OpenThai. T292-T280 paired stratified document bootstrap 95% word-F1 delta intervals: reference A [-0.732,+0.341] pp, B [-0.915,+0.133] pp. No demonstrated T292 improvement over T280. T280-T131 intervals also cross zero. No production promotion; retire this evaluated cohort from future training or tuning. Do not claim an official benchmark score. Exact source metadata/rights evidence, passages, labels and predictions stay private. Published artifact contains only reviewed methodology and aggregate counts/results; for source-level licensing see private retained audit.

Source routes (original public publishers, individual records verified and retained privately):
- [Revenue Department statutory notices](https://www.rd.go.th/21221/page-1.html), Thai Copyright Act section 7 statutory/legal material.
- [ILO Thailand](https://www.ilo.org/rights-and-permissions), attributed press releases or explicitly CC BY reports.
- [Ministry of Culture open data](https://data.go.th/en/dataset/vw_cultural_attractions), CC Attribution public dataset; provenance/known copying screening.
- [Hatyai Academic Journal](https://so01.tci-thaijo.org/index.php/HatyaiAcademicJournal) and [Rama Medical Journal](https://he02.tci-thaijo.org/index.php/ramajournal), article and PDF license agreement required.
- Independent Thai open-source technical documentation project families, license and original/human-author provenance individually verified.
