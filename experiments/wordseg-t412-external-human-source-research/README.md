# T412 — New external human segmentation data feasibility (research only)

## Decision: no acquisition / no fit

A bounded primary-source literature and release-documentation search did not establish a **new, publicly permissible, human-annotated Thai word-boundary training source** independent of the seven pinned OpenThai evaluation sets and retired/source-family reservations. This is a feasibility negative, not evidence that such data does not exist. No corpus was downloaded, no official or retired benchmark dataset opened, and no row, lexeme or example was adopted as training supervision.

Admission requires explicit human annotation provenance and criteria, an upstream license covering text and annotations (not merely code or the paper), train-only lineage and document-level identity independent of excluded sources, and supported mapping to T240 SHORT/LONG. Exact/near raw overlap would still be independently vetoed before access to labels or fitting. Earlier searches and exclusions (T190/T194/T195/T200/T311/T312/T322/T348/T372) remain in force.

## Strongest new corpus lead: TaLAPi (not an eligible release)

Aw et al., *A Linguistically Motivated Word Segmentation and POS Tagging for Thai*, LREC 2014.
Primary [ACL record](https://aclanthology.org/L14-1476/) and [paper](https://aclanthology.org/L14-1476.pdf), §§3,6.

- The reported corpus has approximately 4.2 million words, drawn from 5,489 news and 2,720 lifestyle/entertainment articles. The authors report 11+10 annotators and linguist sampling checks, with sampled word segmentation accuracy 97.58% and reviewer agreement 99.85%. These are sampled checks, not certification of every row.
- Their criteria combine minimum meaningful linguistic units, semantic compositionality and grammatical integration. Foreign compounds with original foreign head-order may be grouped, while adapted Thai-style compounds can be decomposed. This is especially relevant to Payank's desired distinction between lexical units and ordinary productive combinations; not a character-string dictionary.
- Criteria are **not T240-equivalent**: grouping some foreign phrases across spaces conflicts with T240's separate whitespace. A source-aligned audit would be necessary.
- The paper and exact-name release searches did not establish a public corpus download, dataset/text license, train/test document split or raw lineage allowing independence verification. Do not infer permission from access to the publication or assume the journalism is openly licensed. A rights-holder clarification and document-level source description would be required before acquisition; no outreach performed.

## Near-misses and previously examined sources

| Primary documentation | Finding and exclusion |
|---|---|
| [TLTK official Chulalongkorn site](https://stichula.org/thai-language-toolkit/), [author package](https://pypi.org/project/tltk/), [author repository](https://github.com/attapol/tltk) | Hand-segmented TNC4/TTC samples are described as evaluation material, and manual POS/NER corpora are mentioned. Tool's BSD license is not a demonstrated license for underlying third-party text/annotations. No new separable human-word training corpus licensed and traced; TNC family also requires source independence. |
| [LST20 official NECTEC data catalog](https://opend-portal.nectec.or.th/en/dataset/lst20-corpus) | Strong linguistic annotation but commercial usage has additional conditions; excluded previously. No rediscovery claim. |
| [UD Thai-TDT](https://universaldependencies.org/treebanks/th_tdt/) | Manual political news treebank, but retired source family; already excluded. |
| [Thai Trees official dataset card](https://huggingface.co/datasets/wannaphong/ThaiTrees) | Automatic segmentation/parsing, not human word-gold; already retired. |
| [Thai political tweets author repository](https://github.com/c4n/thai-political-tweets) | 41 tweets, ORCHID-style boundaries/POS; not independent validated annotation with demonstrated underlying tweet rights. Small, political/social privacy concern; no acquisition. |
| [Thai WSD primary article](https://www.ijcte.org/index.php?a=show&c=index&catid=66&id=1195&m=content) | Linguist checking of sense contexts across four target words is limited and not independently annotated word boundaries; article license is not a grant for underlying concordance contexts. |
| [Thai idioms instruction maintainer](https://huggingface.co/datasets/pythainlp/thai-idioms-instruction), [G-IdiomAlign official repository](https://github.com/NLP2CT/G-IdiomAlign) | Dictionary/gloss-derived idiom meanings or evaluation equivalences, not context-contrasting human SHORT/LONG. Wiktionary-derived source family not new. |
| [Thai sentence boundaries author repo](https://github.com/capytron/thai-sentence-boundaries) | Explicitly permissive hand-verified sentence-boundary gold, not word boundaries and described as an evaluation set; some previously excluded source families. No use. |

VISTEC TRAIN, Wiki/Pantip/Wisesight, Tatoeba, LST20/Blackboard/TNHC/thtb/Thai Discourse Treebank and other previously documented exclusions were not re-proposed. No newly eligible source was established. No runtime dictionary is proposed. TaLAPi remains a potentially informative annotation-criteria reference only; no new experiment or training recommendation from the available evidence.
