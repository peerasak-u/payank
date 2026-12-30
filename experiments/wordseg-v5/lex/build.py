"""Independent soft lexical knowledge, not benchmark texts or a teacher."""
import pathlib,hashlib,json,gzip,sys,re,math,collections
D=pathlib.Path(__file__).parent
source=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '../../../lex-source/th-wiktionary.jsonl.gz')
expected='660dcdc5b1534f254af435694c5a978a335885548fa5f4d2adfc8b2aeeba7703'
assert hashlib.sha256(source.read_bytes()).hexdigest()==expected,'source snapshot differs'
POS={'noun','verb','adj','adj_noun','adv','classifier','num','pron','particle','conj','prep','intj'}
words=set();types=collections.Counter()
for line in gzip.open(source,'rt'):
 r=json.loads(line)
 if r.get('lang_code')!='th' or r.get('pos') not in POS:continue
 w=r.get('word','')
 if not 2<=len(w)<=24 or not re.fullmatch(r'[\u0E01-\u0E3A\u0E40-\u0E4E]+',w):continue
 words.add(w);types[r['pos']]+=1
N=1<<19;K=5;mask=(1<<32)-1;buf=bytearray(N//8)
def hashpair(w):
 a=2166136261;b=0x9e3779b9
 for c in map(ord,w):
  a=((a^c)*16777619)&mask;b=((b^c)*0x5bd1e995)&mask
 return a,b|1
for w in words:
 a,b=hashpair(w)
 for i in range(K):
  k=(a+i*b)&(N-1);buf[k>>3]|=1<<(k&7)
(D/'words.bloom').write_bytes(buf)
meta={'source':'https://kaikki.org/thwiktionary/raw-wiktextract-data.jsonl.gz','extractionDate':'2026-12-19','dumpDate':'2026-12-02','sourceSha256':expected,'contributors':'Thai Wiktionary contributors','license':'CC BY-SA 4.0','licenseUrl':'https://creativecommons.org/licenses/by-sa/4.0/','modifications':'Only factual Thai headword strings with chosen lexical part-of-speech classes, filtered and hashed into Bloom membership; no glosses, examples, proper names, phrases, or corpus-derived training labels.','wordCount':len(words),'posRows':dict(types),'rawBytes':len(buf),'hashes':K,'fpEstimate':(1-math.exp(-K*len(words)/N))**K,'sha256':hashlib.sha256(buf).hexdigest()}
(D/'metadata.json').write_text(json.dumps(meta,indent=2))
print(json.dumps(meta,indent=2))
