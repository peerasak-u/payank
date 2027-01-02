import urllib.request,urllib.parse,time,xml.etree.ElementTree as ET,json,re,collections
base='https://so02.tci-thaijo.org/index.php/index/oai';NS={'oai':'http://www.openarchives.org/OAI/2.0/','dc':'http://purl.org/dc/elements/1.1/'}
def get(q):
 url=base+'?'+urllib.parse.urlencode(q)
 req=urllib.request.Request(url,headers={'User-Agent':'Payank-metadata-research/1.0'})
 with urllib.request.urlopen(req,timeout=25)as r:return ET.fromstring(r.read(4_000_000))
out={'scope':'official ThaiJo OAI exact set discovery and bounded recent metadata only'}
try:
 x=get({'verb':'ListSets'});sets=x.findall('.//oai:set',NS)
 cand=[]
 for s in sets:
  name=s.findtext('oai:setName','',NS);spec=s.findtext('oai:setSpec','',NS)
  if re.search(r'Silpa Bhirasri|ศิลป์ พีระศรี',name,re.I) and spec:cand.append(spec)
 out.update({'setCountOnePage':len(sets),'matchingJFA':len(cand),'resumptionTokenPresent':bool(x.find('.//oai:resumptionToken',NS)is not None)})
 if len(cand)==1:
  time.sleep(10.5);r=get({'verb':'ListRecords','metadataPrefix':'oai_dc','set':cand[0],'from':'2024-01-01'})
  recs=r.findall('.//oai:record',NS);c=collections.Counter();rights=collections.Counter();langs=collections.Counter()
  for q in recs:
   h=q.find('oai:header',NS);c['deletedHeader']+=h is not None and h.get('status')=='deleted'
   m=q.find('oai:metadata',NS)
   if m is None:continue
   c['metadataPresent']+=1
   def v(k):return [x.text.strip()for x in m.findall('.//dc:'+k,NS)if x.text and x.text.strip()]
   lang=v('language');rg=v('rights');tp=v('type');pub=v('publisher');src=v('source')
   c['languagePresent']+=bool(lang);c['rightsPresent']+=bool(rg);c['typePresent']+=bool(tp);c['publisherPresent']+=bool(pub);c['sourcePresent']+=bool(src)
   th=any(z.lower()in('th','tha','th-th','th_th','thai','ไทย')for z in lang);c['thaiTag']+=th
   permissive=False
   for z in rg:
    mm=re.search(r'creativecommons\.org/licenses/(by(?:-sa)?)/(2\.0|2\.5|3\.0|4\.0)(?:/|$)',z,re.I)
    if mm:permissive=True;rights[mm.group(1).lower()+'/'+mm.group(2)]+=1
    else:rights['other/nonexact']+=1
   c['permissiveExactLink']+=permissive
   research=any(re.search(r'original|research article|บทความวิจัย',z,re.I) and not re.search(r'translat|แปล',z,re.I)for z in tp)
   c['explicitResearchType']+=research;c['thaiRightsResearch']+=th and permissive and research
   langs.update(z.lower() if re.fullmatch(r'[A-Za-z_-]{2,12}',z)else 'other' for z in lang)
  out.update({'boundedRecords':len(recs),'counts':dict(c),'languageTags':dict(langs),'licenseLinks':dict(rights),'oaiErrors':[e.get('code')for e in r.findall('.//oai:error',NS)]})
 else:out['stop']='target set not uniquely present on first page, no substitution or pagination'
except Exception as e:out['errorType']=type(e).__name__
json.dump(out,open('metadata-aggregate.json','x'),indent=2);print(out)
