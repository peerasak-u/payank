import urllib.request,urllib.parse,json,re,collections
q='metadata.languages.id:tha AND metadata.rights.id:cc-by-4.0 AND metadata.publication_date:[2026-07-17 TO 2026-12-31]'
u='https://ir.rmuti.ac.th/api/records?'+urllib.parse.urlencode({'q':q,'size':100,'page':1})
out={'scope':'one public metadata-only query current published and deposited era, no body or identifiers retained'}
try:
 with urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Payank metadata research/1.0','Accept':'application/json'}),timeout=25)as f:r=json.load(f)
 rows=r.get('hits',{}).get('hits',[]);out['totalReported']=r.get('hits',{}).get('total');out['pageRows']=len(rows);c=collections.Counter();eligible=set();types=collections.Counter();years=collections.Counter()
 for x in rows:
  m=x.get('metadata',{});root=(x.get('parent',{})or{}).get('id')or x.get('id');assert root
  lang={v.get('id','')for v in m.get('languages',[])};rights={v.get('id','').lower()for v in m.get('rights',[])}
  ty=m.get('resource_type',{}).get('id','');types[ty if re.fullmatch(r'[a-z-]{1,50}',ty)else 'other']+=1
  dp=m.get('publication_date','');dt=x.get('created','')[:10];pub=bool(re.fullmatch(r'\d{4}-\d\d-\d\d',dp)) and '2026-07-17'<=dp<='2026-12-31';created='2026-07-17'<=dt<='2026-12-31'
  a=x.get('access',{});public=a.get('record')=='public' and a.get('files')=='public' and x.get('files',{}).get('enabled')is True
  typed=any(v in ty for v in ['thesis','report','technicalnote','technical-note'])
  tr=any(re.search('translat|version',str(v.get('relation_type',{}).get('id','')),re.I)for v in m.get('related_identifiers',[]))
  c['fullRecentPublicationDate']+=pub;c['createdAfterCutoff']+=created;c['mainThaiBY4']+='tha'in lang and 'cc-by-4.0'in rights;c['publicFiles']+=public;c['type']+=typed;c['translationOrVersionRelation']+=tr
  # generic rights assertion element presence only, not claim license validity.
  c['customRightsAssertionFieldPresent']+=any(re.search('permission|authorization|rights_holder|license_agreement',k,re.I)for k in (x.get('custom_fields')or{}))
  if pub and created and public and typed and 'tha'in lang and 'cc-by-4.0'in rights and not tr:eligible.add(root)
 out.update(counts=dict(c),types=dict(types),potentialRecentRoots=len(eligible),metadataCapacityPass=len(eligible)>=50,actualGrantAuthorityVerified=False)
except Exception as e:out['errorType']=type(e).__name__+(' '+str(e.code)if hasattr(e,'code')else '')
json.dump(out,open('metadata-aggregate.json','x'),indent=2);print(json.dumps(out))
