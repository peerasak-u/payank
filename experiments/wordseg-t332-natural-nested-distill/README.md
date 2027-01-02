# T332 — preserve nested teacher on original data, natural hard labels appended

T278 exact original nested teacher soft targets and original T277 long geometry weights preserved; T330 15,264 new/repeat hard positions appended with class-prior matched mean1 weights. Fixed b20 ep4 same seeds/threshold/optimizer. No official labels or scores used. Source annotations private pending license.

Strict Word F1 new−repeat +.03254/−.17562 pp (mean CI [−.17229,+.02899]), vs T278 base −.18533/−.11621 (CI [−.26178,−.03830]). Long OOV new−repeat +1.19502/−.10170, vs base −3.12738/+ .58480. Gates fail: preserving old soft teacher does not make this source expansion broad improvement. No transfer or official scoring.
