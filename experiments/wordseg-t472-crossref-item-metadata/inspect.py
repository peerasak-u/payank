import urllib.request,urllib.parse,json,re,time,collections
out=[]
for label,issn in [('JSAI','3027-8163'),('JSSE','2697-410X'),('TJLR','3125-9693')]:
 u=f'https://api.crossref.org/journals/{issn}/works?'+urllib.parse.urlencode({'filter':'from-pub-date:2024-01-01,until-pub-date:2026-12-31,type:journal-article','rows':200,'select':'DOI,type,language,license,ISSN,published,relation'})
 try:
  with urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Payank metadata research/1.0'}),timeout=25)as f:r=json.load(f)
  items=r['message']['items'];cnt=collections.Counter();ids=set();langs=collections.Counter();licenses=collections.Counter()
  for z in items:
   doi=z.get('DOI','').lower()
   if not doi or doi in ids:continue
   ids.add(doi)
   lang=z.get('language','').lower();langs[lang if re.fullmatch(r'[a-z-]{1,12}',lang)else 'missing']+=1
   thai=lang in ('th','tha');cnt['thaiArticleLanguage']+=thai
   valid=False
   for w in z.get('license',[]):
    ver=w.get('content-version','');url=w.get('URL','')
    mat=re.search(r'creativecommons\.org/licenses/(by(?:-sa)?)/(2\.0|2\.5|3\.0|4\.0)(?:/|$)',url,re.I)
    licenses[f'{mat.group(1).lower()}/{mat.group(2)}:{ver}' if mat else 'other-license']+=1
    if mat and ver=='vor':valid=True
   rel=z.get('relation',{});excluded=any(re.search('translat|reprint',k,re.I)for k in rel)
   cnt['explicitPermissiveVOR']+=valid;cnt['thaiAndVOR']+=thai and valid;cnt['translationRelation']+=excluded
   cnt['potentialThaiVOR']+=thai and valid and not excluded
  out.append({'journal':label,'issn':issn,'status':'ok','pageRows':len(items),'totalResults':r['message']['total-results'],'uniqueDOIs':len(ids),'counts':dict(cnt),'languageTags':dict(langs),'licenseCounts':dict(licenses),'metadataGatePotential':cnt['potentialThaiVOR']>=50})
 except Exception as e:out.append({'journal':label,'issn':issn,'status':'error','reason':type(e).__name__+(' '+str(e.code) if hasattr(e,'code') else '')})
 time.sleep(3)
json.dump({'scope':'bounded Crossref item-level metadata only; no body, abstract, author or DOI list stored','journals':out},open('metadata-aggregate.json','x'),indent=2);print(json.dumps(out))
