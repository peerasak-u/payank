import json,pathlib,collections
P=pathlib.Path.cwd();state={r['textSha256']:r for r in map(json.loads,(P/'dual-state-private.jsonl').read_text().splitlines())};mp=json.loads((P/'random-review-map-private.json').read_text());r=list(map(json.loads,(P/'random-audit-review.jsonl').read_text().splitlines()));assert len(r)==len(mp)==150
def parse(s):
 i=0;c=set()
 for t in s.split('|'):assert t;i+=len(t.encode('utf-16-le'))//2;c.add(i)
 return s.replace('|',''),c
st=collections.Counter()
for q in r:
 x=state[mp[q['reviewId']]];a=x['review'];s,c=parse(q['short']);l,d=parse(q['long']);t,g=parse(a['a']);u,h=parse(a['b']);assert s==l==t==u==x['row']['text'] and d<=c
 st['rows']+=1;st['uncertain']+=q['confidence']!='high'
 if q['confidence']!='high':continue
 st['highRows']+=1;st['shortExact']+=c==g==h;st['shortTP']+=len(c&g&h);st['shortTotal']+=len(c)+len(g&h);st['shortDisagreeCuts']+=len(c^(g&h))
o={'scope':'Random accepted-label blind audit of 150 training-only examples excluded from prior targeted third review. Third reviewer disagreement vs dual consensus, not human-gold defect rate. No model/held rows accessed.',**dict(st),'shortBoundaryAgreementF1':2*st['shortTP']/max(1,st['shortTotal']),'shortExactHighRate':st['shortExact']/max(1,st['highRows'])}
(P/'random-audit-aggregate.json').write_text(json.dumps(o,indent=2)+'\n');print(json.dumps(o,indent=2))
