import json,subprocess,time,statistics,os,sys
from openthai_latte_wordseg_lite import Segmenter
rows=json.load(open('sentences.json'));paths=sys.argv[1:];model=Segmenter(unit='short',threads=1)
for _ in range(4):
 for s in rows:assert ''.join(model.tokenize(s))==s
 assert all(''.join(t)==s for t,s in zip(model.tokenize_batch(rows),rows))
p=subprocess.Popen(['taskset','-c','0','node','paired-node.mjs',*paths],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True,bufsize=1);assert json.loads(p.stdout.readline())['ready'];results={k:[] for k in paths+['LATTE serial','LATTE batch']}
for rep in range(7):
 order=list(range(len(paths)+2));order=order[rep%len(order):]+order[:rep%len(order)]
 for i in order:
  if i<len(paths):
   p.stdin.write(str(i)+'\n');p.stdin.flush();r=json.loads(p.stdout.readline());results[paths[i]].append(r['ms'])
  else:
   t=time.perf_counter();out=[model.tokenize(s) for s in rows] if i==len(paths) else model.tokenize_batch(rows);ms=(time.perf_counter()-t)*1000;assert all(''.join(o)==s for o,s in zip(out,rows));results['LATTE serial' if i==len(paths) else 'LATTE batch'].append(ms)
p.stdin.write('-1\n');p.stdin.flush();p.wait();print(json.dumps({'note':'Same pinned CPU0, interleaved warm 7 repeats, model init excluded. Background verification/other jobs may cause contention; not idle.', 'n':100,'chars':sum(map(len,rows)),'times':results,'median':{k:statistics.median(v) for k,v in results.items()}},indent=2))
