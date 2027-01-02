import json
from pathlib import Path
def j(n):return json.loads(Path(n).read_text())
f=j('fit-aggregate.json');q=j('distortion-aggregate.json');gate={}
for s in [6101,7103]:
 d=f['results'][f'D-s{s}-ep16'];a=f['results'][f'A-s{s}-ep16'];dd=q['distortion'][f'D-s{s}'];aa=q['distortion'][f'A-s{s}'];ratio=aa['weightedMSE']/dd['weightedMSE']
 gate[s]={'distortionRatio':ratio,'distortionPass':ratio<=.9,'word':a['strictWordF1']>=d['strictWordF1'],'short':a['shortRecall']>=d['shortRecall'],'extras':a['extra']<=d['extra'],'misses':a['miss']<=d['miss'],'bce':a['weightedBCE']<=d['weightedBCE'],'size':a['bytes']<=min(100000,d['bytes']),'speed':a['medianMs']<=1.15*d['medianMs']}
out={'scope':'historical FIT-only mechanism guard; no independent eval','gate':gate,'pass':all(all(v for k,v in g.items()if k!='distortionRatio')for g in gate.values())}
Path('gate-aggregate.json').open('x').write(json.dumps(out,indent=2)+'\n');print(json.dumps(out))
