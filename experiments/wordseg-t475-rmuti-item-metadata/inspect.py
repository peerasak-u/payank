import urllib.request,urllib.parse,xml.etree.ElementTree as ET,json,re,time,collections
base='https://ir.rmuti.ac.th/oai2d'
ns={'o':'http://www.openarchives.org/OAI/2.0/'}
def req(**p):
 u=base+'?'+urllib.parse.urlencode(p)
 with urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Payank metadata research/1.0'}),timeout=20)as r:return ET.fromstring(r.read(4000000))
out={'scope':'metadata only; no titles, creators, abstract, IDs or raw response stored'}
try:
 root=req(verb='ListMetadataFormats');formats=[x.text for x in root.findall('.//o:metadataPrefix',ns)];out['metadataFormats']=formats
 prefix=next((x for x in formats if 'datacite' in x.lower()),None) or ('oai_dc' if 'oai_dc' in formats else None)
 if not prefix:raise ValueError('no supported metadata')
 time.sleep(3);root=req(verb='ListRecords',metadataPrefix=prefix);records=root.findall('.//o:record',ns);out['format']=prefix;out['pageRecords']=len(records)
 c=collections.Counter();seen=set();langs=collections.Counter();lics=collections.Counter()
 for r in records:
  ident=r.find('o:header/o:identifier',ns)
  if ident is None or ident.text is None or ident.text in seen:continue
  seen.add(ident.text);m=r.find('o:metadata',ns)
  if m is None:continue
  c['withMetadata']+=1;lang=[];rights=[];types=[];access=[]
  for node in m.iter():
   k=node.tag.rsplit('}',1)[-1].lower();v=(node.text or '').strip()
   if k=='language' and v:lang.append(v.lower())
   elif k=='rights':
    rights.extend([v]+[str(x)for name,x in node.attrib.items()if name.lower() in ('rightsuri','rightsidentifier')])
   elif k in ('resourcetype','type'):types.extend([v]+[str(x)for x in node.attrib.values()])
   elif k in ('accessrights','access'):access.append(v)
  th=any(v in ('th','tha','th-th','thai')for v in lang);c['thaiLanguage']+=th;langs.update(v if re.fullmatch(r'[a-z-]{2,12}',v)else 'other' for v in lang)
  ok=False
  for v in rights:
   mat=re.search(r'creativecommons\.org/licenses/(by(?:-sa)?)/(2\.0|2\.5|3\.0|4\.0)(?:/|$)',v,re.I)
   id=re.fullmatch(r'CC-BY(?:-SA)?-(?:2\.0|2\.5|3\.0|4\.0)',v,re.I)
   if mat or id:ok=True;lics['explicit-permissive']+=1
   elif v:lics['other']+=1
  typed=any(re.search(r'thesis|dissertation|technical.note|research.report|วิทยานิพนธ์|ปริญญานิพนธ์|รายงานวิจัย',v,re.I)for v in types)
  c['exactPermissiveRights']+=ok;c['eligibleResourceType']+=typed;c['thaiRightsType']+=th and ok and typed
  c['accessIndication']+=bool(access)
 out.update(uniqueRecords=len(seen),counts=dict(c),languageTags=dict(langs),licenseCounts=dict(lics),resumptionTokenPresent=root.find('.//o:resumptionToken',ns)is not None,metadataPotential=c['thaiRightsType']>=50)
except Exception as e:out['errorType']=type(e).__name__+(' '+str(e.code) if hasattr(e,'code')else '')
json.dump(out,open('metadata-aggregate.json','x'),indent=2);print(json.dumps(out))
