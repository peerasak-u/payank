"""Counts exact shared hashed-feature multiset cancellations on mined train pairs."""
import sys,json,collections,statistics
P=json.load(open('partition-private.json'));V=json.load(open(sys.argv[1]));out=[]
for a in V:
 if P['pairs'][a['id']]['split']!='train':continue
 p,m=a['plus'],a['minus'];common=sum((collections.Counter(p)&collections.Counter(m)).values())
 out.append((common,sum(x==y for x,y in zip(p[:41],m[:41])),sum(x==y for x,y in zip(p[41:],m[41:]))))
M={'trainPairs':len(out),'totalFeaturesPerSide':81,'meanExactlyCancelledFeatureOccurrences':statistics.mean(r[0]for r in out),'minCancelled':min(r[0]for r in out),'maxCancelled':max(r[0]for r in out),'meanSameLegacy41Slots':statistics.mean(r[1]for r in out),'meanSameNew40Slots':statistics.mean(r[2]for r in out),'note':'Counts cancellation by multiset intersection including possible hash collisions; diagnostic from train pairs only.'}
open('cancellation-aggregate.json','w').write(json.dumps(M,indent=2));print(M)
