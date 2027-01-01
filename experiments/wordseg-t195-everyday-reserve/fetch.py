import pathlib,subprocess,json,urllib.parse,time
P=pathlib.Path(__file__).resolve().parent
idx=json.loads((P/'page-index-private.json').read_text())['query']['allpages']
out=[]
for i in range(0,len(idx),20):
 ids='|'.join(str(x['pageid']) for x in idx[i:i+20])
 q=urllib.parse.urlencode({'action':'query','pageids':ids,'prop':'revisions','rvprop':'ids|timestamp|content','rvslots':'main','formatversion':2,'format':'json'})
 url='https://incubator.wikimedia.org/w/api.php?'+q
 result=subprocess.check_output(['curl','-L','--max-time','45','--retry','2','-sS','-A','Payank evaluation research/1.0 (public wiki excerpts)','--',url])
 data=json.loads(result)['query']['pages'];out.extend(data)
 (P/'source-wiki-private.json').write_text(json.dumps(out,ensure_ascii=False))
 print(len(out),flush=True)
 time.sleep(.3)
assert len(out)==len(idx)
