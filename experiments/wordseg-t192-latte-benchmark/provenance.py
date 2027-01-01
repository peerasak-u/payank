import json,pathlib,hashlib,zipfile
p=pathlib.Path('/tmp/payank-next'); meta=json.load(open('hf-meta.json'));tree={x['path']:x for x in json.load(open('hf-tree.json'))};rev='d5f39bcfb592763845ad7a5048726b0f62fd47a2';assert meta['sha']==rev
whl=p/'openthai2_0_latte_wordseg_lite-0.1.2-py3-none-any.whl';asset=p/'latte-site/openthai_latte_wordseg_lite/assets'
def verify(name,file):
 b=file.read_bytes(); x=tree[name]; h=hashlib.sha256(b).hexdigest();ok=(h==x['lfs']['oid']) if 'lfs' in x else hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()==x['oid'];assert len(b)==x['size'] and ok;return {'path':name,'bytes':len(b),'sha256':h,'matchedHFObject':ok}
files=[verify(whl.name,whl)]+[verify(x,asset/x)for x in ['model.int8.onnx','lexicon.txt.gz','charclass.npz','manifest.json']]
with zipfile.ZipFile(whl) as z:
 for f in z.namelist():
  if f.startswith('openthai_latte_wordseg_lite/') and not f.endswith('/'):
   assert z.read(f)==(p/'latte-site'/f).read_bytes(),f
sizes={'modelBytes':files[1]['bytes'],'dictionaryBytes':files[2]['bytes'],'charclassBytes':files[3]['bytes'],'manifestBytes':files[4]['bytes'],'assetsBytes':sum(f['bytes']for f in files[1:]),'wheelBytes':files[0]['bytes'],'wheelCodeIncluded':True}
res={'repo':'https://huggingface.co/iapp/OpenThai2.0-LATTE-WordSeg-Lite','revision':rev,'version':'0.1.2','weightsDictionaryLicense':'CC BY-SA 4.0','codeLicense':'Apache-2.0','modelParameters':1168771,'dictionaryWords':177385,'files':files,'size':sizes,'runtimeInstalledWheelContentExact':True}
pathlib.Path('provenance-aggregate.json').write_text(json.dumps(res,indent=2)+'\n');print(res)
