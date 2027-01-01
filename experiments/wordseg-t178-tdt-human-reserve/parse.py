import pathlib,json,hashlib,re,collections
P=pathlib.Path.cwd();f=P/'source-private.conllu';assert hashlib.sha256(f.read_bytes()).hexdigest()=='5ae31d0b3b16f8681e28932d36acee9e9b4c9ca40c29440574bfe9d33fd612de'
rs=[];doc=0;rejected=collections.Counter();n=0
for b in f.read_text().split('\n\n'):
 lines=b.splitlines();forms=[];t=None;sid=None
 for l in lines:
  if l.startswith('# newdoc'):doc+=1
  elif l.startswith('# text = '):t=l[len('# text = '):]
  elif l.startswith('# sent_id'):sid=l.split('=',1)[-1].strip()
  elif l and not l.startswith('#'):
   c=l.split('\t')
   if len(c)!=10:raise ValueError('conllu')
   if '-'in c[0]or '.'in c[0]:continue
   forms.append(c[1])
 if not forms:continue
 n+=1
 if t is None or sid is None:rejected['missing-metadata']+=1;continue
 pos=0;tokens=[];ok=True
 for f in forms:
  a=pos
  while pos<len(t)and t[pos].isspace():pos+=1
  if pos>a:tokens.append(t[a:pos])
  if not t.startswith(f,pos):ok=False;break
  tokens.append(f);pos+=len(f)
 if not ok or (t[pos:] and not t[pos:].isspace()):rejected['surface-mismatch']+=1;continue
 if pos<len(t):tokens.append(t[pos:])
 assert ''.join(tokens)==t
 rs.append({'id':'T178:'+str(n),'family':'TDT-doc-'+str(doc),'source':'TDT-human-news','partition':'held','text':t,'tokens':tokens})
assert n==239
(P/'parsed-private.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in rs))
out={'source':'https://github.com/UniversalDependencies/UD_Thai-TDT/tree/r2.19','license':'CC-BY-SA-4.0','sourceSHA256':hashlib.sha256((P/'source-private.conllu').read_bytes()).hexdigest(),'sourceRows':n,'docs':doc,'exactAligned':len(rs),'rejected':dict(rejected),'scope':'Human UD word forms align exactly to original # text. No normalization or hypothesized corrections. Quarantine surface mismatches before models. Evaluation-only. No raw publication.'}
(P/'parse-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(out)
