"""Training-only cross-annotator conflict audit. No evaluation rows or predictions."""
import pathlib,json,collections,hashlib,re
P=pathlib.Path(__file__).resolve().parent;W=P.parent
def cuts(s):
 a=s.split('|');i=0;r=set()
 for t in a:i+=len(t.encode('utf-16-le'))//2;r.add(i)
 return r
def tokcuts(a):
 i=0;r=set()
 for t in a:i+=len(t.encode('utf-16-le'))//2;r.add(i)
 return r
seed=list(map(json.loads,(W/'payank-t61-clean-room/clean-train-private.jsonl').read_text().splitlines()))
# Retrieve two author decisions on accepted train rows using text hashes, not original weak labels.
reviews={}
for d in ['payank-t54-own-teacher','payank-t55-mixed-teacher']:
 q=W/d
 mp=json.loads((q/'blind-map-private.json').read_text());a={(r['source'],r['id']):r for r in map(json.loads,(q/'legal-private.jsonl').read_text().splitlines())}
 second={r['reviewId']:r for p in q.glob('blind-review-?.jsonl')for r in map(json.loads,p.read_text().splitlines())}
 for k,v in mp.items():
  r=a[(v['source'],v['id'])];b=second[k]
  if r['partition']!='train':continue
  reviews[v['textSha256']]={'a':r['short'],'la':r['long'],'b':b['short'],'lb':b['long'],'source':d,'category':r['category'],'family':r['family'],'domain':r['domain']}
q=W/'payank-t56-real-teacher'
a={r['reviewId']:r for p in q.glob('review-a*.jsonl')for r in map(json.loads,p.read_text().splitlines())};b={r['reviewId']:r for p in q.glob('review-b*.jsonl')for r in map(json.loads,p.read_text().splitlines())};mp=json.loads((q/'raw-map-private.json').read_text())
for r in map(json.loads,(q/'dataset-final-private.jsonl').read_text().splitlines()):
 if r['partition']!='train':continue
 k=r['id'];reviews[r['textSha256']]={'a':a[k]['short'],'la':a[k]['long'],'b':b[k]['short'],'lb':b[k]['long'],'source':'payank-t56-real-teacher','category':'real-source','family':r['family'],'domain':r['domain']}
for d in ['payank-t58-label-repair','payank-t59-scaled-repair']:
 for r in map(json.loads,(W/d/'repairs-private.jsonl').read_text().splitlines()):
  h=hashlib.sha256(r['text'].encode()).hexdigest();a=r['review_a'];b=r['review_b'];reviews[h]={'a':a['short'],'la':a['long'],'b':b['short'],'lb':b['long'],'source':d,'category':'repair','family':'','domain':r['source']}
by={};groups=collections.defaultdict(list);marked=[]
def legal_char(c):return bool(re.match(r'[ก-ฮะ-ฺเ-๎]',c))
for r in seed:
 h=hashlib.sha256(r['text'].encode()).hexdigest();v=reviews[h];sa=cuts(v['a']);sb=cuts(v['b']);la=cuts(v['la']);lb=cuts(v['lb'])
 shortdiff=sa^sb;longdiff=la^lb;mask=set(r['maskPositions']);# Always retain any previously masked positions not mapped to reviewer cuts
 shortmask=(shortdiff&mask)|(mask-(shortdiff|longdiff));longmask=longdiff&mask
 by[h]={'row':r,'review':v,'shortMask':sorted(shortmask),'longMask':sorted(longmask),'shortDiff':len(shortdiff),'longDiff':len(longdiff)}
 if shortmask:marked.append(h)
 text=r['text'];off=0
 for i,c in enumerate(text):
  if i>0 and legal_char(text[i-1]) and legal_char(c) and off not in shortmask and len(text[i-4:i])==4 and len(text[i:i+4])==4:
   sig=text[i-4:i]+'¦'+text[i:i+4];groups[sig].append((h,off,int(off in sa)))
  off+=len(c.encode('utf-16-le'))//2
conf=[(k,a)for k,a in groups.items()if len({x[2]for x in a})>1 and len({x[0]for x in a})>1]
(P/'context-conflicts-private.json').write_text(json.dumps([{'signature':k,'positions':a}for k,a in conf],ensure_ascii=False))
# Choose all masked-short rows, plus top conflict group members. Deduplicate at row level.
chosen=set(marked)
for sig,a in sorted(conf,key=lambda kv:-len(kv[1])):
 for h,off,v in a:chosen.add(h)
# Separate targeted teams based on actual content/source, not a runtime word list.
lanes=collections.defaultdict(list);maps={}
for h in sorted(chosen):
 x=by[h];r=x['row'];v=x['review'];text=r['text'];cat=v['category'].lower();src=v['source']
 if any(k in cat for k in ['loan','name','indic','royal','khmer'])or re.search('[ฤฦศษ]',text):lane='names-orthography'
 elif re.search(r'[A-Za-z0-9๐-๙@#:/]',text):lane='mixed-numeric'
 elif any(k in cat for k in ['compound','paired','crossed']):lane='compound'
 elif any(k in cat for k in ['grammar','context'])or re.search(r'^(การ|ความ|ผู้|นัก)|[การ]ที่',text):lane='grammar'
 elif src.endswith('real-teacher'):lane='natural-source'
 else:lane='general-repair'
 k='G'+str(len(maps)+1).zfill(4);maps[k]=h;# The reviewer sees text only, not prior decisions or exact conflict offsets.
 lanes[lane].append({'reviewId':k,'text':text})
(P/'review-map-private.json').write_text(json.dumps(maps));(P/'dual-state-private.jsonl').write_text(''.join(json.dumps({'textSha256':h,**x},ensure_ascii=False)+'\n'for h,x in by.items()))
for k,a in lanes.items():(P/f'raw-{k}.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in a))
summary={'scope':'Training-only global consistency analysis; same local 4+4 char context opposite boundary labels is a flag, not necessarily an error. Separate short vs long task disagreement masks, third independent annotation on every short-mask row and conflicting-context row. No benchmarks, held, original weak labels or model outputs.','seed_rows':len(seed),'old_masked_positions':sum(len(r['maskPositions'])for r in seed),'rows_short_mask':len(marked),'short_mask_positions':sum(len(x['shortMask'])for x in by.values()),'long_only_mask_positions':sum(len(set(x['longMask'])-set(x['shortMask']))for x in by.values()),'context_conflict_groups':len(conf),'third_review_rows':len(chosen),'lanes':{k:len(a)for k,a in lanes.items()}}
(P/'quality-selection-aggregate.json').write_text(json.dumps(summary,indent=2)+'\n');print(json.dumps(summary,indent=2))
