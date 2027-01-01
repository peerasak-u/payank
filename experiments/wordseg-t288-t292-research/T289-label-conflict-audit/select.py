#!/usr/bin/env python3
"""Train-only original-group-fold contradiction cohort; emits reviewer raw-only and private mapping."""
import collections, hashlib, itertools, json, pathlib, re
P=pathlib.Path('../rebuild')
rows=[json.loads(l) for l in (P/'v13-private.jsonl').open()]
folds=json.loads((P/'row-folds-private.json').read_text())
roots=json.loads((P/'group-roots-private.json').read_text())
assert len(rows)==len(folds)==len(roots)==10698
assert all(r['partition']=='train' for r in rows)
assert all(''.join(r['tokens'])==r['text']==''.join(r['longTokens']) for r in rows)
families={}
for g,k in zip(roots,folds):
    assert families.setdefault(str(g),k)==k
thai=re.compile(r'^[ก-ฮะ-ฺเ-๎]+$')
def sha(t):return hashlib.sha256(t.encode('utf8')).hexdigest()
def utf16(t):return len(t.encode('utf-16-le'))//2
def write_jsonl(p,data):
    pathlib.Path(p).write_text(''.join(json.dumps(o,ensure_ascii=False,separators=(',',':'))+'\n' for o in data))
def scan(included):
    a=collections.defaultdict(lambda:{'M':[],'S':[]})
    for i,r in enumerate(rows):
        if folds[i]!=included:continue
        if any(r.get(x) for x in ('maskPositions','shortMaskPositions','longMaskPositions')):continue
        # Python positions here are Unicode codepoints; serialized offsets are UTF16.
        S=r['tokens'];L=r['longTokens'];lc={0};p=0
        for x in L:p+=len(x);lc.add(p)
        p=0
        for j,t in enumerate(S):
            start=p;p+=len(t)
            def item(end,cut):
                return {'row':i,'root':str(roots[i]),'fold':folds[i],
                        'focusStart':utf16(r['text'][:start]),'focusEnd':utf16(r['text'][:end]),
                        'interiorCut':None if cut is None else utf16(r['text'][:cut]),
                        'leftContext':r['text'][max(0,start-6):start],
                        'rightContext':r['text'][end:min(end+6,len(r['text']))]}
            if 7<=len(t)<=25 and thai.fullmatch(t) and start in lc and p in lc and not any(start<x<p for x in lc):
                a[t]['M'].append(item(p,None))
            if j+1<len(S):
                w=t+S[j+1];end=p+len(S[j+1])
                if 7<=len(w)<=25 and thai.fullmatch(w) and all(x in lc for x in (start,p,end)) and not any(start<x<end and x!=p for x in lc):
                    a[w]['S'].append(item(end,p))
    return a
def count_roots(x):return len({v['root'] for v in x})
def prioritize(a,c):
    return (-min(count_roots(a[c]['M']),count_roots(a[c]['S'])),
            -(count_roots(a[c]['M'])+count_roots(a[c]['S'])),sha('rank|'+c))
def choose_contexts(a,w,k,used):
    # Choose four distinct roots/rows; two contexts per hard state, diverse nearby context.
    # Limit 12 hashed candidate roots per label for deterministic small combinatorial search.
    cand={}
    for state in ('M','S'):
        d={}
        ordered=sorted(a[w][state],key=lambda x:sha(f'ctx|{k}|{w}|{state}|{x["root"]}|{x["row"]}|{x["focusStart"]}'))
        for x in ordered:
            if x['root'] in used:continue
            d.setdefault(x['root'],x)
        cand[state]=list(d.values())[:12]
    best=None;answer=None
    for m1,m2 in itertools.combinations(cand['M'],2):
      for s1,s2 in itertools.combinations(cand['S'],2):
        xs=[m1,m2,s1,s2]
        if len({x['root'] for x in xs})!=4 or len({x['row'] for x in xs})!=4:continue
        # Same original fold only; prefer different immediate surroundings.
        key=(-len({(x['leftContext'],x['rightContext']) for x in xs}),
             sha(f'pick|{k}|{w}|'+'|'.join(x['root'] for x in xs)))
        if best is None or key<best:best=key;answer=xs
    return answer
selected=[];stats=[]
for k in range(3):
    # Selection for original fold k depends only on labels in that same fold.
    a=scan(k)
    conflicts=[c for c,d in a.items() if d['M'] and d['S'] and any(x['root']!=y['root'] for x in d['M'] for y in d['S'])]
    usable=[c for c in conflicts if count_roots(a[c]['M'])>=2 and count_roots(a[c]['S'])>=2]
    used=set();chosen=[]
    for w in sorted(usable,key=lambda c:prioritize(a,c)):
        xs=choose_contexts(a,w,k,used)
        if xs is None:continue
        chosen.append(w)
        for x,state in zip(xs,['M','M','S','S']):
            assert x['fold']==k
            used.add(x['root'])
            selected.append({**x,'originalFold':k,'surface':w,'originalState':state,
                  'mergeRoots':count_roots(a[w]['M']),'splitRoots':count_roots(a[w]['S'])})
        if len(chosen)==8:break
    assert len(chosen)==8,(k,len(chosen),len(usable))
    stats.append({'originalFold':k,'trainingRows':sum(f==k for f in folds),'hardDistinctRootConflictForms':len(conflicts),
                  'eligibleForms':len(usable),'selectedForms':len(chosen),'selectedRows':4*len(chosen),
                  'uniqueRoots':len(used),'mergeRows':2*len(chosen),'splitRows':2*len(chosen),
                  'selectedTrainingFoldCounts':dict(collections.Counter(x['fold'] for x in selected if x['originalFold']==k))})
# Each original-fold pack is independently shuffled. Inputs reveal no focus, labels or strata.
rawmap={0:{},1:{},2:{}};id_to_text={};mapping=[]
for x in selected:
    r=rows[x['row']];b='c'+sha('T289|'+r['text'])[:16]
    assert id_to_text.setdefault(b,r['text'])==r['text']
    rawmap[x['originalFold']][b]={'id':b,'text':r['text']}
    m={k:v for k,v in x.items() if k not in ('leftContext','rightContext')};m['blindID']=b
    m['sourceRowID']=r['id'];mapping.append(m)
raw=[]
for k in range(3):
    pack=sorted(rawmap[k].values(),key=lambda x:sha('blind-order|'+x['id']))
    write_jsonl(f'raw-fold{k}.jsonl',pack);raw+=pack
write_jsonl('id-map-private.jsonl',mapping)
agg={'scope':'Strict train-only v13; each original fold independently scans only labels and roots in that fold. Review packs contain only raw text and opaque IDs. A held-outer model may consume only other original-fold packs. No benchmark or retired data.',
     'inputRows':len(rows),'inputRoots':len(families),'selectedAssignments':len(selected),'uniqueForms':len({x['surface'] for x in selected}),
     'uniqueRawRows':len({x['id'] for x in raw}),'reviewBatchCounts':[len(rawmap[k]) for k in range(3)],'folds':stats}
pathlib.Path('selection-aggregate.json').write_text(json.dumps(agg,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(agg,indent=2))
