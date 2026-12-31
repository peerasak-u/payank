"""Corpus-only diversity and effective exposure diagnostics. Never read official benchmark."""
import json,collections,math,re,pathlib
TH=re.compile(r'^[ก-ฮะ-ฺเ-๎]+$')
def stats(p):
 c=collections.Counter();r=0;chars=0;source=collections.Counter();bigrams=collections.Counter()
 for l in open(p):
  x=json.loads(l);t=[w for w in x['tokens'] if TH.fullmatch(w)];c.update(t);bigrams.update(zip(t,t[1:]));r+=1;chars+=len(x['text']);source[x['source']]+=1
 n=sum(c.values());return {'rows':r,'chars':chars,'thaiTokens':n,'wordTypes':len(c),'hapaxTypes':sum(v==1 for v in c.values()),'typesAtLeast5':sum(v>=5 for v in c.values()),'uniqueAdjacentWordPairs':len(bigrams),'pairTokens':sum(bigrams.values()),'top100TokenShare':sum(v for _,v in c.most_common(100))/n,'top100PairShare':sum(v for _,v in bigrams.most_common(100))/max(1,sum(bigrams.values()))},c
a,ca=stats('s3/data/train.jsonl');b,cb=stats('quality-t5/final-train.jsonl');c,cc=stats('quality-t6/diverse-train.jsonl')
auth=collections.Counter()
for l in open('s3/data/train.jsonl'):
 r=json.loads(l)
 if r['source'] in {'wiki','tatoeba','talpco-weakword'}:auth.update(w for w in r['tokens'] if TH.fullmatch(w))
# Counts reflect inconsistent labels, not true vocabulary or benchmark generalization.
report={'original':a,'T5':b,'T6':c,'authenticTypes':len(auth),'authenticTypesAtLeast5':sum(v>=5 for v in auth.values()),'T6RetainedAuthenticTypesAtLeast5':sum(v>=5 and w in cc for w,v in auth.items()),'note':'Token-type counts reflect weak labels and spelling, not true dictionary coverage. Near-duplicate reduction and lexical repair change token counts. No official benchmark or results.'}
pathlib.Path('quality-t6/coverage.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
