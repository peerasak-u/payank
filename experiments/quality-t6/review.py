import json,collections,hashlib,pathlib
P=pathlib.Path('quality-t6');r=json.load(open(P/'review.json'));m={int(i):s.split('|') for i,s in (l.rstrip('\n').split('\t') for l in open(P/'manual-lines.tsv'))}
uncertain={11,13,24,27,28,29,30,32,33,34,36,38,39}
def cuts(ts):
 p=0;ret=[0]
 for s in ts:p+=len(s);ret.append(p)
 return ret
def spans(ts):c=cuts(ts);return set(zip(c[:-1],c[1:]))
def legal(s,i):return i==0 or i==len(s) or (s[i] not in 'ัิีึืฺุู็่้๊๋์ํ๎' and s[i-1] not in 'เแโใไ')
out=[];stat=collections.defaultdict(collections.Counter)
for i,row in enumerate(r):
 ts=m[i];assert ''.join(ts)==row['text'],(i,''.join(ts),row['text']);cs=cuts(ts);assert all(legal(row['text'],c) for c in cs),(i,cs)
 a=stat[row['source']];a['reviewed']+=1
 if i in uncertain:a['uncertainOrTypo']+=1;continue
 gs=spans(ts)
 for name in ('weak','teacher'):
  x=spans(row[name].split('|'));a[name+'TP']+=len(x&gs);a[name+'Pred']+=len(x);a[name+'Gold']+=len(gs)
 out.append({k:row[k] for k in ['id','source','runKey','sourceRowSha','runStart','runEnd']}|{'cuts':cs,'originalCuts':cuts(row['weak'].split('|'))})
 a['accepted']+=1;a['corrected']+=row['weak'].split('|')!=ts
for s,a in stat.items():
 for n in ('weak','teacher'):
  a[n+'F1']=100*2*a[n+'TP']/max(1,a[n+'Pred']+a[n+'Gold'])
(P/'reviewed-cuts.json').write_text(json.dumps(out,indent=2));(P/'aggregate.json').write_text(json.dumps({'sources':stat,'note':'Independent T5 train-only T1 disagreement active review, biased hard-case sample, not representative or human gold. Excluded uncertain/typo examples from corrections.'},indent=2))
print(json.dumps(stat,indent=2))
