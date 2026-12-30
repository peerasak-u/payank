# Extract factual lexical compounds; no definitions or example text.
import pathlib,json,re,collections,hashlib
D=pathlib.Path(__file__).resolve().parent;SRC=D/'../../../lex-source/en-th-wiktionary.jsonl'
assert hashlib.sha256(SRC.read_bytes()).hexdigest()=='a9afaf7191a4e2d9d976a893a58fb68039bce657784ca8af7cab48d35e0a2e66'
thai=re.compile(r'[\u0E01-\u0E3A\u0E40-\u0E4E]+');mark=set('ัิีึืฺุู็่้๊๋์ํ๎');lead=set('เแโใไ')
def legal(w,i):return i in (0,len(w)) or (w[i] not in mark and w[i-1] not in lead)
m=collections.defaultdict(set)
for line in SRC.open():
 r=json.loads(line);w=r.get('word','')
 if r.get('lang_code')!='th' or r.get('pos') not in ('noun','verb','adj','adv','pron','prep','conj','classifier','particle','num','intj') or not thai.fullmatch(w):continue
 for t in r.get('etymology_templates',[]):
  n=t.get('name');a=t.get('args',{})
  if n not in {'com','compound','com+'} or a.get('1')!='th':continue
  ks=sorted(int(k) for k in a if k.isdigit() and int(k)>=2)
  if not 2<=len(ks)<=4 or ks!=list(range(2,2+len(ks))):continue
  parts=[a[str(k)].strip('-') for k in ks]
  if not all(thai.fullmatch(x) for x in parts) or ''.join(parts)!=w:continue
  edges=[0]
  for x in parts:edges.append(edges[-1]+len(x))
  if all(legal(w,i) for i in edges):m[w].add(tuple(parts))
out={w:list(next(iter(p))) for w,p in m.items() if len(p)==1 and len(w)>=4}
(D/'work/data/compound-lex.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')))
print('Independent unambiguous compound headwords',len(out))
