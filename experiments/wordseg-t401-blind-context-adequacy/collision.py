# Run only after frozen accepted private rendering. Aggregates, never raw/ID/name examples.
import json,collections
rows=[json.loads(l)for l in open('collision-records-private.jsonl')if l.strip()]
pairs=collections.defaultdict(list)
for row in rows:pairs[row['pair']].append(row)
assert all(len(x)==2 and x[0]['whole']!=x[1]['whole'] for x in pairs.values())
out={}
for field in ('A','vector','B'):
 by=collections.defaultdict(list)
 for r in rows:by[r[field]].append(r)
 opposing=[q for q in by.values()if any(v['whole']for v in q) and not all(v['whole']for v in q)]
 within=sum(q[0][field]==q[1][field] for q in pairs.values())
 out[field]={'alignedPairs':len(pairs),'withinOppositeLabelCollisions':within,'withinOppositeLabelCollisionRate':within/len(pairs) if pairs else None,'crossPairOpposingGroups':sum(len({v['pair']for v in q})>1 for q in opposing),'allOpposingGroups':len(opposing),'rowsInOpposingGroups':sum(map(len,opposing)),'deterministicMinimumMemberErrors':sum(min(sum(v['whole']for v in q),sum(not v['whole']for v in q))for q in opposing)}
open('collision-aggregate.json','w').write(json.dumps(out,indent=2)+'\n')
