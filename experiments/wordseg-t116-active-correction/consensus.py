"""Two independent new annotations of broad old raw train; no old weak labels read."""
import json,pathlib,hashlib,collections
P=pathlib.Path.cwd();mp=json.loads((P/'raw-map-private.json').read_text());raw={r['reviewId']:r['text']for i in range(1,7)for r in map(json.loads,(P/f'raw-batch-{i}.jsonl').read_text().splitlines())}
def parse(s):
 a=s.split('|');assert all(a) and not any(t.strip() and any(c.isspace()for c in t)for t in a);i=0;c=set()
 for t in a:i+=len(t.encode('utf-16-le'))//2;c.add(i)
 return ''.join(a),c,a
def read(side):
 out={}
 for i in range(1,7):
  ids={r['reviewId']for r in map(json.loads,(P/f'raw-batch-{i}.jsonl').read_text().splitlines())};rs=list(map(json.loads,(P/f'review-{side}{i}.jsonl').read_text().splitlines()));assert len(rs)==len(ids)
  for r in rs:
   k=r['reviewId'];assert k in ids and k not in out and r['confidence']in('high','uncertain')
   try:
    t,s,_=parse(r['short']);l,c,_=parse(r['long']);assert t==l==raw[k] and c<=s
   except (AssertionError,UnicodeError):
    r={**r,'confidence':'uncertain','invalid_structure':True}
   out[k]=r
 return out
a=read('a');b=read('b');assert set(a)==set(b)==set(mp)
stats=collections.Counter();by=collections.defaultdict(collections.Counter);out=[];quar=[]
for k,r in a.items():
 q=b[k];v=mp[k];
 if r.get('invalid_structure')or q.get('invalid_structure'):
  stats['invalidStructure']+=1;quar.append({'id':k,'reason':'invalid_structure','a':r,'b':q});continue
 text,s,tok=parse(r['short']);_,l,ltok=parse(r['long']);_,s2,_=parse(q['short']);_,l2,_=parse(q['long']);sm=s^s2;lm=l^l2
 for c in [stats,by[v['arm']]]:
  c['rows']+=1;c['shortExact']+=s==s2;c['longExact']+=l==l2;c['bothExact']+=not(sm|lm);c['shortTP']+=len(s&s2);c['shortTotal']+=len(s)+len(s2);c['longTP']+=len(l&l2);c['longTotal']+=len(l)+len(l2);c['uncertainRows']+=r['confidence']!='high'or q['confidence']!='high'
 if r['confidence']!='high'or q['confidence']!='high':quar.append({'id':k,'reason':'uncertain','a':r,'b':q});continue
 if len(sm|lm)>max(2,round(.15*len(text))):quar.append({'id':k,'reason':'many_disagreements','a':r,'b':q});continue
 out.append({'id':k,'rowIndex':v['rowIndex'],'source':v['source'],'arm':v['arm'],'domain':v['source'],'category':'broad-reannotation','text':text,'textSha256':v['textSha256'],'tokens':tok,'longTokens':ltok,'short':r['short'],'long':r['long'],'partition':'train','maskPositions':sorted(sm),'shortMaskPositions':sorted(sm),'longMaskPositions':sorted(lm),'reviewStatus':'partial'if sm|lm else'exact'})
 stats['accepted']+=1;stats['acceptedPartial']+=bool(sm|lm)
(P/'before-legal-private.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in out));(P/'quarantine-private.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in quar))
metric=lambda c:{**c,'shortBoundaryAgreementF1':2*c['shortTP']/max(1,c['shortTotal']),'longBoundaryAgreementF1':2*c['longTP']/max(1,c['longTotal'])}
o={'scope':'Targeted active-correction raw training rows reannotated independently in fresh AI contexts; never old weak labels. Separate S/L masks, uncertain rows quarantined. All train-only, no held/model data.','overall':metric(stats),'by_arm':{k:metric(v)for k,v in by.items()},'shortMasked':sum(len(r['shortMaskPositions'])for r in out),'longMasked':sum(len(r['longMaskPositions'])for r in out),'quarantined':len(quar)}
(P/'consensus-aggregate.json').write_text(json.dumps(o,indent=2)+'\n');print(o)
