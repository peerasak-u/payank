# Use only after all four masked single-vote reviewer packs are frozen. No model predictions.
import json,collections,numpy as np
read=lambda p:[json.loads(l)for l in open(p)if l.strip()]
assignment=read('assignment-private.jsonl');votes={}
for reviewer in range(4):
 q=read(f'review-r{reviewer}.jsonl')
 expected={r['anon'] for r in assignment if r['reviewer']==reviewer and r['supported']}
 assert len(q)==len(expected) and {r['id']for r in q}==expected
 for v in q:
  assert v['decision']in ('ONE','MULTIPLE','UNSURE') and v['id']not in votes
  votes[v['id']]=v['decision']
member=collections.defaultdict(list);pair_assign=collections.defaultdict(list)
for a in assignment:
 member[(a['arm'],a['rawId'])].append(a);pair_assign[a['pair']].append(a)
for q in pair_assign.values():assert len(q)==4 and len({a['reviewer']for a in q})==4 and len({(a['arm'],a['rawId'])for a in q})==4
byPair=collections.defaultdict(dict);reviewerStats=collections.defaultdict(lambda:collections.defaultdict(lambda:[0,0,0]))
for (arm,rid),items in member.items():
 assert len(items)==1
 a=items[0];d=votes[a['anon']] if a['supported'] else 'UNSURE'
 correct=int((d=='ONE' and a['whole'])or(d=='MULTIPLE' and not a['whole']))
 row={'correct':correct,'abstain':int(d=='UNSURE'),'decision':d,'supported':a['supported']}
 byPair[a['pair']].setdefault(arm,[]).append(row)
 byPair[a['pair']]['group']=a['group'];byPair[a['pair']]['author']=a['author']
 st=reviewerStats[a['reviewer']][arm];st[0]+=1;st[1]+=correct;st[2]+=int(d=='UNSURE')
def features(v):
 assert len(v)==2
 return np.array([int(all(x['correct']for x in v)),sum(x['correct']for x in v),int(any(x['abstain']for x in v)),sum(x['abstain']for x in v)],dtype=float)
group=collections.defaultdict(list);authors=collections.defaultdict(list);allpair=[]
for key,q in byPair.items():
 z=np.stack([features(q[a])for a in ('A','B')]);group[q['group']].append((q['author'],z));authors[q['author']].append(z);allpair.append(z)
x=np.stack(allpair);n=len(x)
def metrics(z):
 m=z.mean(axis=0)
 return {'bothCorrectPct':(m[:,0]*100).tolist(),'rowAccuracyPct':(m[:,1]*50).tolist(),'pairAnyAbstainPct':(m[:,2]*100).tolist(),'bothMemberDecisivePct':(100-m[:,2]*100).tolist(),'rowCoveragePct':(100-m[:,3]*50).tolist(),'rowConditionalAccuracyPct':(100*m[:,1]/np.maximum(1e-12,2-m[:,3])).tolist()}
group_rows=list(group.values());cross=any(len({a for a,_ in q})>1 for q in group_rows)
strata=collections.defaultdict(list)
for q in group_rows:strata['all' if cross else q[0][0]].append(np.stack([z for _,z in q]))
rng=np.random.default_rng(40101);boot=[]
for _ in range(10000):
 y=[]
 for gs in strata.values():
  for i in rng.integers(0,len(gs),len(gs)):y.extend(gs[i])
 m=np.stack(y).mean(axis=0)
 boot.append([m[0,0]*100,m[1,0]*100,(m[1,0]-m[0,0])*100,(m[1,2]-m[0,2])*100,(m[1,3]-m[0,3])*50])
ci=np.quantile(boot,[.025,.975],axis=0)
m=metrics(x);byAuthor={a:metrics(np.stack(q))for a,q in authors.items()}
def adequate(j):return m['bothCorrectPct'][j]>=75 and ci[0,j]>=60 and m['rowCoveragePct'][j]>=80 and all(v['bothCorrectPct'][j]>=60 for v in byAuthor.values())
gain=m['bothCorrectPct'][1]-m['bothCorrectPct'][0]
meaningful=bool(adequate(1) and gain>=10 and ci[0,2]>0 and m['pairAnyAbstainPct'][1]<=m['pairAnyAbstainPct'][0] and m['rowCoveragePct'][1]>=m['rowCoveragePct'][0])
decision='time-clause-extraction-before-fit' if meaningful else 'focus-current-training' if adequate(0) else 'stop-context-direction'
result={'version':2,'singleVotePerMemberArm':True,'pairs':n,'coarsestGroups':len(group),'metrics':m,'byAuthor':byAuthor,'byReviewerDescriptive':reviewerStats,'reviewerCountAxes':['rows','correct','abstain'],'bootstrap95CI':{'axes':['A both correct','B both correct','B-A both correct','B-A pair any abstain','B-A row abstain'],'values':ci.tolist(),'stratifiedByAuthor':not cross},'adequate':[bool(adequate(0)),bool(adequate(1))],'clauseMeaningfulGain':meaningful,'decision':decision,'note':'Single-vote human content adequacy upper bound, not model accuracy; interreviewer agreement not measurable; no tuning.'}
open('review-score-aggregate.json','w').write(json.dumps(result,indent=2)+'\n')
