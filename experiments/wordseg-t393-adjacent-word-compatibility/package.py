import pathlib,collections,struct,math,json,shutil,numpy as np,hashlib
P=pathlib.Path.cwd();M=4096;L=1<<23
assert json.load(open('oracle-aggregate.json'))['allGatesPass']
fit=json.load(open('fit-aggregate.json'))
out={}
def codec(raw):
 lev=raw[:8];symbols=raw[8:];assert len(symbols)==1<<20 and max(symbols)<8
 count=collections.Counter(symbols);target=[count[i]*M/len(symbols)for i in range(8)];freq=[max(1,math.floor(v))for v in target]
 while sum(freq)<M:freq[max(range(8),key=lambda i:target[i]-freq[i])]+=1
 while sum(freq)>M:freq[max((i for i in range(8)if freq[i]>1),key=lambda i:freq[i]-target[i])]-=1
 cum=[sum(freq[:i])for i in range(8)];state=L;z=bytearray()
 for s in reversed(symbols):
  fr=freq[s];limit=((L>>12)<<8)*fr
  while state>=limit:z.append(state&255);state>>=8
  state=(state//fr)*M+(state%fr)+cum[s]
 return lev+struct.pack('<I8HI',len(symbols),*freq,state)+bytes(reversed(z))
for policy in ['6101','7103','rounded']:
 for k in range(3):
  if policy=='rounded':
   source=P/f'../T342-seed-soup/packages/rounded-new-f{k}';cfg=json.load(open(source/'result.json'));packed=(source/'weights.rans').read_bytes()
  else:
   source=P/'../rebuild/template-20';stem=P/f'../T341-combined-natural-nested/new-f{k}-s{policy}-ep4';cfg=json.load(open(str(stem)+'.json'));assert cfg.pop('bits')==20;cfg['threshold']=-.3;packed=codec(pathlib.Path(str(stem)+'.bin').read_bytes())
  for mode in ['base','pair','arc']:
   tag=f'{policy}-f{k}-{mode}';d=P/'packages'/tag;shutil.copytree(source,d,dirs_exist_ok=True);(d/'weights.rans').write_bytes(packed);c=cfg.copy()
   if mode!='base':
    h=P/f'fit-{policy}-outer{k}-{mode}-config.json';assert hashlib.sha256(h.read_bytes()).hexdigest()==fit['pools'][f'fit-{policy}-outer{k}']['fits'][mode]['configSHA256'];c['head']=json.load(open(h))
   (d/'result.json').write_text(json.dumps(c,separators=(',',':'))+'\n')
