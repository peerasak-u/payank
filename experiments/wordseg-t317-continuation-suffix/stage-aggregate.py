import pathlib,re,json,hashlib
P=pathlib.Path('.');a=[]
for s in [6101,7103]:
 for k in [0,1,2]:
  names=f'f{k}-s{s}';log=(P/f'base-{names}.log').read_text()
  matches=re.findall(r'(repeat|new)-f\d-s\d+ suffix (\d+) rate ([\d.]+) orderFNV64 (\d+) loss ([\d.]+) trainAccuracy ([\d.]+) codeChanges (\d+) finalDiffVsBase (\d+) exactTotalUpdates (\d+)',log)
  assert len(matches)==2 and matches[0][3]==matches[1][3] and all(m[1]=='5000' and float(m[2])==.02 and m[8]==matches[0][8] for m in matches)
  verified=0
  for ep in [0,1,2,4]:
   for ext in ['bin','json']:
    orig=pathlib.Path(f'../T274-width-oof/b20-{names}-ep{ep}.{ext}').read_bytes();new=(P/f'base-{names}-ep{ep}.{ext}').read_bytes();assert orig==new;verified+=1
  a.append({'seed':s,'fold':k,'baselineFilesComparedExact':verified,'matchedSuffixOrderHash':matches[0][3],'exactUpdates':int(matches[0][8]),'arms':[{'arm':m[0],'loss':float(m[4]),'onlineAccuracy':float(m[5]),'codeChanges':int(m[6]),'changedCodesVsBase':int(m[7])}for m in matches]})
assert len(a)==6
open('stage-aggregate.json','w').write(json.dumps(a,indent=2)+'\n');print(a)
