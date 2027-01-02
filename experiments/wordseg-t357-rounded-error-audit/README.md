# T357 — fixed rounded model error audit, internal grouped development only

T342 frozen rounded-new, same original fold predictions, own v13 zero-mask rows (8,445). No other reviewer labels, official/retired/T343 data, training, threshold tuning or gold updates. Full error inventory: 4,446 false cuts, 2,004 missed cuts, 73,515/80,696 exact gold word spans. Position sample of 50 each drawn with fixed SHA-256 salt T357-position-v1 ranking, round-robin across four broad source categories × four gold-length categories. False cuts attributed to containing gold token; misses to longer adjacent non-whitespace gold token (ties left), so no double count. Length measured in UTF-16 units, 7+ThaiOOV is wholly Thai raw-substring absence from outer training complement. 7+other includes seen Thai and non-Thai. Exact-word recall counts non-whitespace gold spans; false-cut-span rates count spans with at least one internal predicted cut; missing-gap rates count missed gold token boundaries including whitespace boundaries.

| Length | Gold words | Exact recall % | Words internally split | Internal-split rate % | Missed cuts / attributed gold boundaries |
|---|---:|---:|---:|---:|---:|
|1–3|36533|95.92|64|.18|338/20085|
|4–6|28616|90.78|1176|4.11|871/35534|
|7+other|11614|87.53|1029|8.86|399/18466|
|7+ThaiOOV|3933|59.19|1316|33.46|396/6469|

| Source grouping | Gold words | Exact recall % | Internal-split rate % | False cuts | Missed cuts |
|---|---:|---:|---:|---:|---:|
|Coverage|37857|90.82|4.65|2096|956|
|Wiki|18103|87.99|6.09|1559|603|
|Authored/other|13888|92.12|3.79|581|320|
|Sentence corpora|10848|95.98|1.83|210|125|

Manual classification at exact target offset (one category each, not etymology of neighboring words). **Native orthography** includes ordinary native-word adjacency segmentation even absent a specific spelling anomaly; this is not evidence of spelling causation. Indic/Khmer refers to clearly difficult Indic/Khmer-word adjacency; cannot infer origin from spelling alone. Whitespace/numeric includes abbreviations and punctuation/identifier shape.

| Category | False sample | Miss sample | False poststratified share % | Miss share % |
|---|---:|---:|---:|---:|
|Compound granularity|18|11|38.66|21.43|
|Particle/function/grammar|9|13|28.06|31.95|
|Native orthography/adjacency|4|11|2.82|16.96|
|Indic/Khmer complex spelling/adjacency|0|1|0|3.13|
|Name/loan/mixed|3|12|7.06|21.82|
|Whitespace/numeric/abbreviation|16|0|23.41|0|
|Ambiguous gold label|0|2|0|4.71|

Avoidable = clearer contextual distinction or generic surface rule plausibly could recover gold; not a promise. Ambiguous = conventional segmentation granularity or name extent unclear; not gold correction permission. False 18 avoidable/32 ambiguous (weighted21.52/78.48%); missed 29/21 (weighted51.87/48.13%). These category shares weight sample positions by their stratum's population/sample ratio, but sample contains recurring words and correlated roots, no reliable confidence interval or independent-human assessment.

## Priorities to test prospectively (not tuned here)
1. Clear malformed abbreviation/initial/punctuation/identifier paths in false splits: generic shape/context rule respecting explicit whitespace, not a literal-word table. Test independent authored train-only cases and controls (sentence-final punctuation, Thai/Latin numeric/identifier separation), then fixed grouped held diagnostic. False-cut population concentrated in 4–6 length rather than only short ≤3; do not infer 16/50 sample rate is full population.
2. Broad missed-boundary syntax/no-memorization supervision: paired contexts for function particles, native verb/object or subject/verb adjacency, name/title and name/ordinary word junctions; explicit matched S-only contrasts and train-only blind review. Model may overmerge nearby independent words when emphasizing long-unit recall. Especially target diverse named and formal contexts, not just long scripts; a larger family-specific dictionary isn't warranted.
3. Most false splits reflect compound/lexical granularity, particularly 7+ raw-OOV. Don't simply reward merges to force score. Distinguish independently meaningful transparent compounds vs opaque conventional terms, preserve contract and quantify disagreement in prospective high-quality data. Wiki is harder than sentence corpora; lexical/annotation convention and domain both confounded, no unique cause. Small etymology-specific expert is not yet justified by this sample (one Indic/Khmer target, no strong evidence of orthographic specific cause). 

Reproducible selection and inventory: node select.mjs; manual private classification; python aggregate.py. Public code/aggregate only README.md, select.mjs, aggregate.py, selection-aggregate.json, audit-aggregate.json. Raw IDs, hashes, offsets, examples and per-position classifications private. No scores from official benchmark and no new candidate.
