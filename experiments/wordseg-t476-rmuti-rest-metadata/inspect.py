import urllib.request,urllib.parse,json,re,collections
u='https://ir.rmuti.ac.th/api/records?'+urllib.parse.urlencode({'q':'metadata.languages.id:tha AND metadata.rights.id:cc-by-4.0','size':100,'page':1})
out={'scope':'one fixed public metadata query only; no full files, descriptions, authors, IDs retained'}
try:
 with urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Payank metadata research/1.0','Accept':'application/json'}),timeout=25)as f:r=json.load(f)
 hits=r.get('hits',{});rows=hits.get('hits',[]);out['totalReported']=hits.get('total');out['pageRows']=len(rows);c=collections.Counter();roots=set();eligible=set();types=collections.Counter();years=collections.Counter()
 for x in rows:
  m=x.get('metadata',{});root=(x.get('parent',{}) or {}).get('id') or x.get('id');assert root
  roots.add(root);lang={dict(v).get('id','')for v in m.get('languages',[])};rights={dict(v).get('id','').lower()for v in m.get('rights',[])}
  ty=m.get('resource_type',{}).get('id','');types[ty if re.fullmatch(r'[a-z-]{1,50}',ty)else 'other']+=1
  y=m.get('publication_date','')[:4];years[y if y.isdigit()else 'unknown']+=1
  a=x.get('access',{});public=a.get('record')=='public' and a.get('files')=='public';f=x.get('files',{});enabled=f.get('enabled') is True
  th='tha'in lang;by='cc-by-4.0'in rights;typed=any(k in ty for k in ['thesis','report','technicalnote','technical-note'])
  c['thai']+=th;c['BY4']+=by;c['candidateType']+=typed;c['publicRecordFiles']+=public;c['fileEnabled']+=enabled;c['descriptionPresent']+=bool(m.get('description'))
  if th and by and typed and public and enabled:eligible.add(root)
 out.update(uniqueRoots=len(roots),potentialEligibleRoots=len(eligible),counts=dict(c),typeCounts=dict(types),publicationYears=dict(years),metadataPotential=len(eligible)>=50)
except Exception as e:out['errorType']=type(e).__name__+(' '+str(e.code)if hasattr(e,'code')else '')
json.dump(out,open('metadata-aggregate.json','x'),indent=2);print(json.dumps(out))
