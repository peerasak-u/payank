import pathlib,json,hashlib,collections as C,numpy as np
P=pathlib.Path.cwd();W=P.parent
arms=['disagreement','rarity'];meta={k:json.loads((P/(k+'-pool-meta-private.json')).read_text())for k in arms}
groups={k:C.defaultdict(list)for k in arms}
for k in arms:
 for i,r in enumerate(meta[k]):groups[k][r['band'],r['positions']].append(i)
pairs=[]
for key in sorted(set(groups['disagreement'])&set(groups['rarity'])):
 a,b=groups['disagreement'][key],groups['rarity'][key]
 candidates=sorted((abs(meta['disagreement'][i]['length']-meta['rarity'][j]['length']),meta['rarity'][j]['hash'],meta['disagreement'][i]['hash'],i,j)for i in a for j in b)
 seenA=set();seenB=set()
 for _,_,_,i,j in candidates:
  if i in seenA or j in seenB:continue
  seenA.add(i);seenB.add(j);pairs.append((i,j))
pairs.sort(key=lambda p:hashlib.sha256(('T112-match-'+meta['rarity'][p[1]]['hash']).encode()).hexdigest())
X0=np.memmap(W/'payank-t75-clean-broad-growth/clean-features-private.u32',dtype='<u4',mode='r').reshape(-1,43)
base_features=set(np.unique(X0[:,2:]).tolist());base_hash=set(np.unique(X0[:,2:]&((1<<18)-1)).tolist())
summary={'scope':'Exact match per pair on Wiki source, no masks, both first blind reviewers high and identical S/L to each other and frozen final, same Unicode codepoint length band (40 chars), exact new legal-feature positions per pair; minimum absolute length-pair greedy deterministic, excludes T77 random arm, no feature truncation. Same v5 base and same pair order.','baseRows':5318,'basePositions':len(X0),'poolRows':{k:len(v)for k,v in meta.items()},'matchedRowsPerArm':len(pairs),'arms':{},'unmatchedRarity':len(meta['rarity'])-len(pairs)}
for i,k in enumerate(arms):
 X=np.memmap(P/(k+'-pool-private.u32'),dtype='<u4',mode='r').reshape(-1,43)
 chosen=[meta[k][p[i]]for p in pairs];parts=[X[r['offset']:r['offset']+r['positions']]for r in chosen];Y=np.concatenate(parts)
 with open(P/(k+'-features-private.u32'),'wb')as f:X0.tofile(f);Y.tofile(f)
 features=set(np.unique(Y[:,2:]).tolist());hashed=set(np.unique(Y[:,2:]&((1<<18)-1)).tolist())
 summary['arms'][k]={'rows':len(chosen),'positions':len(Y),'characters':sum(r['length']for r in chosen),'utf16Characters':sum(r['utf16']for r in chosen),'meanChars':sum(r['length']for r in chosen)/len(chosen),'bands':dict(C.Counter(r['band']for r in chosen)),'positionByBand':dict(C.Counter({band:sum(r['positions']for r in chosen if r['band']==band)for band in set(r['band']for r in chosen)})),'selectionArm':dict(C.Counter(r['arm']for r in chosen)),'shortPositive':int(Y[:,0].sum()),'longPositive':int(Y[:,1].sum()),'distinctRawFeatures':len(features),'novelRawFeatures':len(features-base_features),'novelB18Buckets':len(hashed-base_hash),'matrixSha256':hashlib.sha256((P/(k+'-features-private.u32')).read_bytes()).hexdigest()}
 (P/(k+'-matched-meta-private.json')).write_text(json.dumps(chosen))
assert summary['arms'][arms[0]]['positions']==summary['arms'][arms[1]]['positions']
summary['matchedPositionsPerArm']=summary['arms'][arms[0]]['positions'];summary['pairMeanAbsLengthDifference']=np.mean([abs(meta['disagreement'][i]['length']-meta['rarity'][j]['length'])for i,j in pairs]);summary['pairMaxAbsLengthDifference']=max(abs(meta['disagreement'][i]['length']-meta['rarity'][j]['length'])for i,j in pairs)
(P/'match-aggregate.json').write_text(json.dumps(summary,indent=2)+'\n');print(summary)
