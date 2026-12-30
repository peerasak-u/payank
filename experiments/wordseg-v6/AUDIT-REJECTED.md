# Rejected pre-audit experimental family

The first V5/V6/V7 dev selections were frozen independently. At 00:08 ICT on 31 December 2026, the official post-freeze overlap audit counted **one normalized TUD row overlapping the independent wiki-new training source**. All other source counts were zero. The evaluation stopped before producing any official model prediction or score. No overlapping text was inspected or used to adjust the model. All weights trained with wiki-new are rejected and will not be published as a clean model. A separate clean rerun excludes every record in that source from both train and dev; historical dev scores are not comparable with the reduced clean dev snapshot.

Clean rerun branch: https://github.com/peerasak-u/payank/tree/experiment/wordseg-clean-night
