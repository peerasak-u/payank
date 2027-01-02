import urllib.request,urllib.parse,time,xml.etree.ElementTree as ET,json,collections,re
NS={'oai':'http://www.openarchives.org/OAI/2.0/','dc':'http://purl.org/dc/elements/1.1/'}
out=[]
for host in ['sc01','li01','so02']:
 u=f'https://{host}.tci-thaijo.org/index.php/index/oai?verb=ListRecords&metadataPrefix=oai_dc'
 try:
  req=urllib.request.Request(u,headers={'User-Agent':'Payank-metadata-research/1.0'})
  with urllib.request.urlopen(req,timeout=20)as r:b=r.read(4_000_000)
  root=ET.fromstring(b);records=root.findall('.//oai:record',NS);cnt=collections.Counter();langs=collections.Counter();rights=collections.Counter();types=collections.Counter()
  for rec in records:
   m=rec.find('oai:metadata',NS)
   if m is None:continue
   def v(k):return [x.text.strip() for x in m.findall('.//dc:'+k,NS) if x.text and x.text.strip()]
   lang=v('language');rg=v('rights');tp=v('type');pub=v('publisher');src=v('source')
   cnt['recordsWithMetadata']+=1;cnt['languagePresent']+=bool(lang);cnt['rightsPresent']+=bool(rg);cnt['typePresent']+=bool(tp);cnt['publisherPresent']+=bool(pub);cnt['sourcePresent']+=bool(src)
   # Report aggregate normalized language tags only, and CC license types; never raw rights text.
   th=any(z.lower() in ('th','tha','th-th','th_th','thai','ไทย')for z in lang)
   cnt['thaiTag']+=th;cnt['languageOnlyThai']+=th and len(lang)==1
   permissive=False
   for z in rg:
    mm=re.search(r'creativecommons\.org/licenses/(by(?:-sa)?)/(2\.0|2\.5|3\.0|4\.0)(?:/|$)',z,re.I)
    if mm:permissive=True;rights[mm.group(1).lower()+'/'+mm.group(2)]+=1
    elif 'creativecommons.org/licenses/' in z.lower():rights['other_cc_link']+=1
    else:rights['no_permissive_exact_link']+=1
   cnt['exactPermissiveLink']+=permissive;cnt['thaiAndPermissive']+=th and permissive
   research=any(re.search(r'original|research article|บทความวิจัย',z,re.I) and not re.search(r'translat|แปล',z,re.I) for z in tp)
   cnt['explicitResearchType']+=research;cnt['thaiRightsResearch']+=th and permissive and research
   langs.update(z.lower() if re.fullmatch(r'[A-Za-z_-]{2,12}',z) else 'other language text' for z in lang)
   types.update('research-type'if re.search(r'original|research article|บทความวิจัย',z,re.I)else 'other type' for z in tp)
  out.append({'host':host,'status':'ok','pageRecords':len(records),'counts':dict(cnt),'languageTags':dict(langs),'licenseLinks':dict(rights),'types':dict(types),'hasResumption':bool(root.find('.//oai:resumptionToken',NS) is not None)})
 except Exception as e:out.append({'host':host,'status':'failed','errorType':type(e).__name__})
 time.sleep(10.5)
json.dump({'scope':'one OAI metadata page per three documented ThaiJo hosts; no text/abstracts/raw retained','hosts':out},open('metadata-aggregate.json','x'),indent=2);print(json.dumps(out,indent=2))
