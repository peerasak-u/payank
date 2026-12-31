"""Combine two independently gated raw-text sources without labels, preserve provenance and gates."""
import json,pathlib,hashlib,numpy as np
H=pathlib.Path(__file__).resolve().parent; parents=[H.parent/'pseudo-tatoeba',H.parent/'pseudo-massive'];sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
outrows=[];runs=[];idx=[];off=0;ri=0;rowbase=0;ml=[];counts={}
binary=['train.x.bin','train.local.bin','train.legal.bin','train.length.bin','train.mask.bin','train.teacher-logits.f16']
for n in binary:(H/n).write_bytes(b'')
seen=set()
for p in parents:
 meta=json.load(open(p/'teacher-targets.json'));assert meta['studentTrainSha']==sha(p/'pseudo-texts.jsonl') and meta['studentRunsSha']==sha(p/'train.runs.jsonl') and meta['targetSha']==sha(p/'train.teacher-logits.f16') and meta['maskSha']==sha(p/'train.mask.bin')
 raw=list(map(json.loads,(p/'pseudo-texts.jsonl').open()));rr=list(map(json.loads,(p/'train.runs.jsonl').open()));ii=list(map(json.loads,(p/'train.index.jsonl').open()));assert len(raw)==meta['rows'] and len(rr)==meta['runs']
 for r in raw:
  h=r['normalizedSha256'];assert h not in seen;seen.add(h);outrows.append(r)
 for r in rr:
  assert 'gold' not in r and r['pseudo'];runs.append(r|{'runId':r['runId']+ri,'rowId':r['rowId']+rowbase})
 for w in ii:
  assert w['pseudo'];idx.append(w|{'runId':w['runId']+ri,'offset':w['offset']+off})
 for n in binary:
  with (H/n).open('ab') as f:f.write((p/n).read_bytes())
 ml.append({'dir':p.name,'selectionSha':sha(p/'selection.json'),'targetManifestSha':sha(p/'teacher-targets.json'),'rows':meta['rows'],'positiveGate':meta['positiveGate'],'negativeGate':meta['negativeGate']})
 for k in ['legalPositions','positiveGate','negativeGate','teacherCharCount','windowsWithAnyGate']:counts[k]=counts.get(k,0)+meta[k]
 off+=meta['shape'][0];ri+=meta['runs'];rowbase+=meta['rows']
for n,rows in [('pseudo-texts.jsonl',outrows),('train.runs.jsonl',runs),('train.index.jsonl',idx)]:(H/n).write_text(''.join(json.dumps(x,ensure_ascii=False,separators=(',',':'))+'\n' for x in rows))
assert len(outrows)==1863 and sum(w['length'] for w in idx)==off
mask=np.memmap(H/'train.mask.bin',mode='r',dtype=np.uint8);assert mask.sum()==counts['positiveGate']+counts['negativeGate'] and len(mask)==off*12
assert (np.memmap(H/'train.length.bin',mode='r',dtype=np.uint8)==255).all()
m={'parents':ml,'studentTrainSha':sha(H/'pseudo-texts.jsonl'),'studentRunsSha':sha(H/'train.runs.jsonl'),'targetSha':sha(H/'train.teacher-logits.f16'),'maskSha':sha(H/'train.mask.bin'),'shape':[off,12],'rows':len(outrows),'runs':len(runs),'gateCoverage':float(mask.sum()/counts['legalPositions']),**counts,'teacherMix':'0.5*T1+0.5*T2-0.5; same unchanged fixed gates','gate':'positive: T1>.5 & T2>0 & mix>=6; negative: T1<=.5 & T2<=0 & mix<=-3; all others abstain','note':'Soft BCE only; no full pseudo segmentation, hard targets or span loss. All source reserve and reviewed gold IDs excluded.'}
(H/'teacher-targets.json').write_text(json.dumps(m,indent=2));print({k:m[k] for k in ['rows','runs','shape','targetSha','maskSha','studentTrainSha','gateCoverage','positiveGate','negativeGate']})
