"""Conservative source formatting trim, preserve every line terminator to retain ASI semantics.
Skip source with possible multiline template or escaped newline. No symbol/grammar/weights rewriting.
"""
import pathlib,shutil,json,hashlib
P=pathlib.Path.cwd();W=P.parent;models={'T100-95K':'payank-t100-compact-champion/packages/T94-95K','T96-46K':'payank-t96-rans-pack/packages/T91-46K','T96-95K':'payank-t96-rans-pack/packages/T74-95K','T96-291K':'payank-t96-rans-pack/packages/T87-291K','T96-T57':'payank-t96-rans-pack/packages/T57-291K'}
def size(p):return sum(x.stat().st_size for x in p.rglob('*')if x.is_file())
summary={}
for k,v in models.items():
 src=W/v;d=P/'packages'/k;shutil.copytree(src,d,dirs_exist_ok=True);saved=0;files=[]
 for f in d.rglob('*'):
  if f.suffix not in ['.mjs','.js']:continue
  s=f.read_text();lines=s.splitlines(keepends=True)
  # No multiline templates or escaped physical newline. Keep newlines, preserve interior text.
  if any(l.count(chr(96))%2 or l.rstrip('\r\n').endswith(chr(92)) for l in lines):continue
  o=''.join(('\n'if l.lstrip().startswith('//')and l.endswith('\n')else '' if l.lstrip().startswith('//')else l.lstrip(' \t'))for l in lines)
  if len(o.encode())<len(s.encode()):f.write_text(o);saved+=len(s.encode())-len(o.encode());files.append(str(f.relative_to(d)))
 summary[k]={'rawPackageBytes':size(src),'trimmedPackageBytes':size(d),'savedBytes':saved,'source':v,'files':files}
(P/'trim-aggregate.json').write_text(json.dumps({'scope':'Conservative source formatting trim: only leading space/tab, whole-line // comments; preserve line breaks (ASI) and skip possible multiline templates/escaped newlines. No grammar/parameter changes, weights remain lossless.', 'models':summary},indent=2)+'\n')
