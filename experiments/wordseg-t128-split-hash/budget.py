"""Exact storage Pareto on FIT-selected threshold for every candidate; no held or official."""
import pathlib,collections,struct,shutil,json,hashlib,math
P=pathlib.Path.cwd()
M=4096;L=1<<23;cap=json.load(open('../payank-t117-hardS-champion/trim-aggregate.json'))['models']['T114-hardS']['trimmedPackageBytes']
def size(p):return sum(x.stat().st_size for x in p.rglob('*')if x.is_file())
fit=json.load(open('frozen-fit.json'));out=[]
for a in fit['arms']:
 k=a['id'];src=P/'packages'/k;d=P/'budget-packages'/k;shutil.copytree(src,d,dirs_exist_ok=True)
 cfg=json.load(open(d/'result.json'));cfg['threshold']=a['threshold'];(d/'result.json').write_text(json.dumps(cfg,separators=(',',':'))+'\n')
 b=(d/'weights.bin').read_bytes();symbols=[(v>>s)&3 for v in b[4:-1]for s in (0,2,4,6)];counts=collections.Counter(symbols);targets=[counts[i]*M/len(symbols)for i in range(4)];freq=[max(1,math.floor(t))for t in targets]
 while sum(freq)<M:freq[max(range(4),key=lambda i:targets[i]-freq[i])]+=1
 while sum(freq)>M:freq[max((i for i in range(4)if freq[i]>1),key=lambda i:freq[i]-targets[i])]-=1
 cum=[sum(freq[:i])for i in range(4)];state=L;z=bytearray()
 for s in reversed(symbols):
  f=freq[s];limit=((L>>12)<<8)*f
  while state>=limit:z.append(state&255);state>>=8
  state=(state//f)*M+(state%f)+cum[s]
 packed=b[:4]+struct.pack('<I4H',len(symbols),*freq)+b[-1:]+struct.pack('<I',state)+bytes(reversed(z))
 (d/'weights.rans').write_bytes(packed);(d/'weights.bin').unlink();shutil.copyfile(P/'unpack.mjs',d/'unpack.mjs')
 p=d/'runtime.mjs';s=p.read_text();assert "read('weights.bin')"in s;p.write_text("import{unpackWeights}from'./unpack.mjs';\n"+s.replace("read('weights.bin')","unpackWeights(read('weights.rans'))"))
 for f in d.rglob('*'):
  if f.suffix not in ['.mjs','.js']:continue
  s=f.read_text();lines=s.splitlines(keepends=True)
  if any(l.count(chr(96))%2 or l.rstrip('\r\n').endswith(chr(92)) for l in lines):continue
  o=''.join(('\n'if l.lstrip().startswith('//')and l.endswith('\n')else '' if l.lstrip().startswith('//')else l.lstrip(' \t'))for l in lines)
  if len(o.encode())<len(s.encode()):f.write_text(o)
 out.append({'id':k,'fitObjective':a['objective'],'threshold':a['threshold'],'old':a['scores']['old']['objective'],'fresh':a['fresh'],'packageBytes':size(d),'weightSha256':hashlib.sha256(b).hexdigest(),'withinT117Budget':size(d)<=cap,'within69000Bytes':size(d)<=69000})
out.sort(key=lambda a:(-a['fitObjective'],a['packageBytes'],a['id']))
front=[a for a in out if not any(b['fitObjective']>=a['fitObjective'] and b['packageBytes']<=a['packageBytes'] and (b['fitObjective']>a['fitObjective'] or b['packageBytes']<a['packageBytes'])for b in out)]
budget=[a for a in out if a['withinT117Budget']]
summary={'scope':'Size-aware fit Pareto (all frozen candidate checkpoints, each threshold fit-selected only; exact lossless rANS and conservative identical formatting trim). Budget fixed to existing T117 disk size, not adjusted by result; no official or held.','budgetBytes':cap,'bestWithinBudget':budget[0] if budget else None,'all':out,'pareto':front}
(P/'budget-aggregate.json').write_text(json.dumps(summary,indent=2)+'\n');print('best',summary['bestWithinBudget']);print('pareto',front)
