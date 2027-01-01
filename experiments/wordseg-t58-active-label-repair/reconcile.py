"""Compare two independently blind AI reviews against existing weak labels and frozen T55 training predictions.
No public raw text. Use only legal positions from original feature cache and consensus cuts."""
import json,pathlib,re,collections,hashlib,numpy as np,os
P=pathlib.Path(__file__).resolve().parent;W=P.parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())));C=W/'payank-t26-cache';T=W/'payank-t55-mixed-teacher/packages/web-trim'
old=list(map(json.loads,(R/'quality-t23-refine/train.jsonl').read_text().splitlines()));mp=json.loads((P/'raw-map-private.json').read_text());raw={r['reviewId']:r['text']for i in range(1,7)for r in map(json.loads,(P/f'raw-batch-{i}.jsonl').read_text().splitlines())}
# Pipe inside raw text is rare and explicitly uncertain; quarantine any unrepresentable separator rather than infer.
def parse(s):
 a=s.split('|');assert all(a) and not any(t.strip() and any(c.isspace()for c in t)for t in a)
 i=0;c=set()
 for t in a:i+=len(t.encode('utf-16-le'))//2;c.add(i)
 return ''.join(a),c,a
def read(side):
 out={}
 for i in range(1,7):
  keys={r['reviewId']for r in map(json.loads,(P/f'raw-batch-{i}.jsonl').read_text().splitlines())}
  a=list(map(json.loads,(P/f'review-{side}{i}.jsonl').read_text().splitlines()));assert len(a)==len(keys)
  for r in a:
   k=r['reviewId'];assert k in keys and k not in out and r['confidence'] in ('high','uncertain')
   if '|' in raw[k] or r['confidence']=='uncertain':
    out[k]={**r,'usable':False};continue
   try:
    s,cs,_=parse(r['short']);l,cl,_=parse(r['long']);assert s==l==raw[k] and cl<=cs
   except (AssertionError,UnicodeError):
    out[k]={**r,'usable':False};continue
   out[k]={**r,'usable':True}
 return out
A=read('a');B=read('b');assert set(A)==set(B)==set(mp)
X=np.memmap(C/'train.u32',dtype='<u4',mode='r').reshape(-1,84);ids,start,nums=np.unique(X[:,0],return_index=True,return_counts=True);ranges={int(i):(int(s),int(n))for i,s,n in zip(ids,start,nums)}
rawWeights=(T/'weights.bin').read_bytes();levels=np.frombuffer(rawWeights,dtype='i1',count=4).astype(np.float32);pack=np.frombuffer(rawWeights,dtype='u1',offset=4);ix=np.arange(1<<20,dtype=np.uint32);w=levels[(pack[ix>>2]>>((ix&3)*2))&3];cfg=json.loads((T/'result.json').read_text());bias=cfg['bias']-cfg['threshold'];scale=cfg['scale']
groups=collections.defaultdict(collections.Counter);sources=collections.defaultdict(collections.Counter);positions=[];repairs=[];uncertain=[]
for k,v in mp.items():
 a=A[k];b=B[k];arm=v['arm'];src=v['source'];g=groups[arm];h=sources[src];g['rows']+=1;h['rows']+=1
 if not a['usable'] or not b['usable']:g['quarantined']+=1;h['quarantined']+=1;uncertain.append({'id':k,'reason':'uncertain_or_invalid','a':a,'b':b});continue
 text,sa,tok=parse(a['short']);_,la,ltok=parse(a['long']);_,sb,_=parse(b['short']);_,lb,_=parse(b['long'])
 assert text==old[v['rowIndex']]['text'] and hashlib.sha256(text.encode()).hexdigest()==v['textSha256']
 start,n=ranges[v['rowIndex']];x=X[start:start+n];m=w[x[:,3:44]].sum(1)*scale+bias;mask=sa^sb|la^lb
 g['acceptedRows']+=1;h['acceptedRows']+=1
 for q,z in [(g,None),(h,None)]:q['shortExact']+=sa==sb;q['longExact']+=la==lb;q['bothExact']+=not mask
 changed=0
 for i,t in enumerate(x[:,1]):
  t=int(t);s=int(t in sa);s2=int(t in sb);l=int(t in la);l2=int(t in lb);oldGold=int(x[i,2]);pred=int(m[i]>0)
  for q in [g,h]:
   q['legalPositions']+=1;q['shortTP']+=s*s2;q['shortTotal']+=s+s2;q['longTP']+=l*l2;q['longTotal']+=l+l2
  if t in mask:
   g['disputedPositions']+=1;h['disputedPositions']+=1;continue
  for q in [g,h]:
   q['consensusPositions']+=1;q['oldWrong']+=oldGold!=s;q['modelWrong']+=pred!=s;q['oldExtraCuts']+=oldGold==1 and s==0;q['oldMissingCuts']+=oldGold==0 and s==1
   q['labelWrongModelRight']+=oldGold!=s and pred==s;q['modelWrongLabelRight']+=pred!=s and oldGold==s;q['bothWrong']+=oldGold!=s and pred!=s
  if oldGold!=s:changed+=1
  if oldGold!=s or pred!=s:positions.append((start+i,s,l,arm=='active',oldGold,pred))
 repairs.append({'id':k,'rowIndex':v['rowIndex'],'arm':arm,'source':src,'text':text,'tokens':tok,'longTokens':ltok,'maskedPositions':sorted(mask),'changedOldPositions':changed,'review_a':a,'review_b':b})
np.asarray(positions,dtype='<u4').tofile(P/'repair-positions-private.u32');(P/'repairs-private.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in repairs));(P/'quarantine-private.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in uncertain))
def metrics(c):
 return {**c,'shortBoundaryAgreementF1':2*c['shortTP']/max(1,c['shortTotal']),'longBoundaryAgreementF1':2*c['longTP']/max(1,c['longTotal']),'oldLabelErrorRate':c['oldWrong']/max(1,c['consensusPositions']),'modelErrorRate':c['modelWrong']/max(1,c['consensusPositions'])}
o={'scope':'Existing weak training only. Two fresh-context independent AI teachers; uncertain/invalid rows quarantine; disagreeing legal positions masked. Compare original weak labels and T55 prediction to consensus, not human-gold truth and not evaluation accuracy. No duplicate training feature rows.','groups':{k:metrics(c)for k,c in groups.items()},'by_source':{k:metrics(c)for k,c in sources.items()},'repairPositions':len(positions),'acceptedRows':len(repairs),'quarantinedRows':len(uncertain)}
(P/'reconcile-aggregate.json').write_text(json.dumps(o,indent=2)+'\n');print(json.dumps(o,indent=2))
