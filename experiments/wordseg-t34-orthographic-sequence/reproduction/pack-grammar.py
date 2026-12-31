"""Lossy FP16 count storage with fixed 6-bit abstract symbol IDs, no pruning."""
import json,struct,pathlib,hashlib,numpy as np
d=json.load(open('binary-wordness-grammar.json'));buf=bytearray();meta={k:v for k,v in d.items()if k!='streams'};meta['packing']='uint16 bigram / uint24 trigram fixed 6-bit symbols plus IEEE float16 counts, no pruning';meta['streams']=[]
for s in d['streams']:
 assert len(s['vocab'])<=64
 m={'name':s['name'],'vocab':s['vocab'],'classes':{}}
 for k,x in s['classes'].items():
  off=len(buf);values=x['unigram'];assert max(values)<65504
  buf.extend(np.asarray(values,dtype='<f2').tobytes())
  for a,b,c in x['bigram']:
   assert c<65504;buf.extend(struct.pack('<H',(a<<6)|b));buf.extend(np.asarray(c,dtype='<f2').tobytes())
  for a,b,c,n in x['trigram']:
   assert n<65504;buf.extend(((a<<12)|(b<<6)|c).to_bytes(3,'little'));buf.extend(np.asarray(n,dtype='<f2').tobytes())
  m['classes'][k]={'offset':off,'unigrams':len(values),'bigrams':len(x['bigram']),'trigrams':len(x['trigram'])}
 meta['streams'].append(m)
mb=json.dumps(meta,separators=(',',':')).encode();pathlib.Path('binary-wordness-packed.json').write_bytes(mb);pathlib.Path('binary-wordness-packed.bin').write_bytes(buf)
result={'format':meta['packing'],'metadataBytes':len(mb),'weightBytes':len(buf),'combinedBytes':len(buf)+len(mb),'metadataSha256':hashlib.sha256(mb).hexdigest(),'weightsSha256':hashlib.sha256(buf).hexdigest(),'rawJSONBytes':pathlib.Path('binary-wordness-grammar.json').stat().st_size,'scope':'Fixed FP16 count compression, no held parameter selection.'}
pathlib.Path('packing-aggregate.json').write_text(json.dumps(result,indent=2));print(result)
