"""Aggregate already-frozen independent-dev evidence; do not read or publish test rows/errors."""
from pathlib import Path
import json
R=Path(__file__).resolve().parent
history=[
('V5-clean', 'wordseg-v5-clean','Thai-run','models/results-selected-benchmark.json'),
('V6-clean','wordseg-v6-clean/work-maskweak','Thai-run','models/results-benchmark.json'),
('V7-clean','wordseg-v7-clean/work','Thai-run','models/results-benchmark.json'),
('V8','wordseg-v8/work','Thai-run','models/results-benchmark.json'),
('V9 cascade','wordseg-v9/work-cascade','Thai-run','models/results-benchmark.json'),
('V10 widehash','wordseg-v10/work-widehash','Thai-run','models/results-benchmark.json'),
('V11 Q4 hybrid','wordseg-v11/work','Thai-run','models/results-benchmark.json'),
('V12 orthography','wordseg-v12/work','Full-text','models/results-benchmark.json'),
('V13 hybrid+orthography','wordseg-v13/work','Full-text','models/results-benchmark.json'),
('V14 exact word auxiliary','wordseg-v14/work','Thai-run',''),
('V16 source balanced','wordseg-v16/work','Thai-run','models/results-benchmark.json'),
('V17 lattice','wordseg-v17/work','Full-text','models/results-benchmark.json'),
('V18 confidence gate','wordseg-v18/work','Full-text','models/results-benchmark.json'),
('V19 balanced hybrid','wordseg-v19/work','Full-text','models/results-benchmark.json'),
('V20 selective lexical correction','wordseg-v20/work','Thai-run','models/results-benchmark.json'),
('V21 span sketch','wordseg-v21/work','Full-text','models/results-benchmark.json'),
('V22 feature dropout','wordseg-v22/work','Thai-run',''),
('V23 balanced widehash','wordseg-v23/work','Thai-run','models/results-benchmark.json'),
('V24 wide Q4 hybrid','wordseg-v24/work','Full-text','models/results-benchmark.json'),
('V25 small complement','wordseg-v25/hybrid','Full-text','models/results-benchmark.json'),
('V26 morphology wide','wordseg-v26/work','Thai-run',''),
('V28 weak curriculum','wordseg-v28/work','Thai-run',''),
('V29 adaptive lexical','wordseg-v29/work','Full-text','models/results-benchmark.json'),
('V30 entity/dialect synthetic','wordseg-v30/work','Thai-run',''),
('V31 local interpolation','wordseg-v31/work','Full-text','models/results-benchmark.json'),
('V32 prior-scale grid','wordseg-v32/work','Full-text',''),
('V33 multi-scale context','wordseg-v33/work','Thai-run',''),
('V34 threshold extension','wordseg-v34/work','Full-text',''),
('V35 small-seed diversity','wordseg-v35/hybrid','Full-text',''),
('V36 floppy ensemble','wordseg-v36/work','Full-text','models/results-benchmark.json'),
('V37 expected word F1','wordseg-v37/work','Full-text','models/results-benchmark.json')]
rows=[];body=[]
for name,folder,metric,result in history:
 p=R/folder;f=p/'models/frozen.json'
 if not f.exists():
  nop=p/'models/no-promotion.json'
  if nop.exists():
   z=json.load(nop.open());rows.append((name,metric,f"{z['v']['f1']*100:.5f}%",'—','not run','not promoted','—'))
  else: rows.append((name,metric,'training','—','—','—','—'))
  continue
 x=json.load(f.open());id=x['selection']['id'];dev=x['selection']['f1'];size=x.get('size')
 if not size:
  size=next(v for v in json.load((p/'models/sizes.json').open()) if v['id']==id)
 raw=size['rawBytes'];audit=p/'models/overlap.json';auditstatus='not run'
 if audit.exists():auditstatus='0 overlap' if all(n==0 for s in json.load(audit.open()).values() for n in s.values()) else 'REJECT'
 score=p/result if result else None;official='pending' if result else 'not promoted';bf='—';s=None
 if score and score.exists():
  v=json.load(score.open());s=v.get(id) or (next(iter(v.values())) if len(v)==1 else None)
  if s and isinstance(s,dict) and 'avg_word_f1' in s:official=f"{s['avg_word_f1']:.2f}%";bf=f"{s['avg_boundary_f1']:.2f}%"
  else:official='score format check';s=None
 if name.startswith('V20') and dev<=.9025810577030038:official='not promoted'
 if name.startswith('V37') and not s:official='not scored; V36 passed'
 rows.append((name,metric,f"{dev*100:.5f}%",f"{raw:,}",auditstatus,official,bf))
 if s and auditstatus=='0 overlap' and raw<=(1440000 if name.startswith(('V36','V37')) else 1000000):body.append((name,raw,s['avg_word_f1'],s['avg_word_f1_unrounded'],s['avg_boundary_f1']))
print('# Overnight Thai word segmentation experiment record\n')
print('Original target: >80.00% official OpenThai2.0 WordSeg seven-set macro Word F1, standalone raw runtime ≤1,000,000 bytes. 85% stretch. At 07:13 ICT user explicitly raised raw limit to floppy disk size; V36 uses conservative 1,440,000 raw byte cap. Historical 1 MB and expanded floppy results are separate. Selection and tuning solely independent dev, official evaluation after freeze; exact JS replay, pinned benchmark 08fb0d91d870da6ed3acb7bf2a5f676e88697ea0.\n')
print('Original V5/V6/V7 rejected without official scoring after one exact normalized overlapping TUD row in independent wiki-new source. Entire source removed (49,983 train / 999 dev rows); all clean reruns audited separately. Zero exact normalized overlap is not a guarantee of no semantic/near duplication.\n')
print('| Experiment | Dev metric | Independent dev F1 | Raw bytes | Exact overlap audit | Official Word F1 | Boundary F1 |\n|---|---|---:|---:|---|---:|---:|')
for row in rows:print('| '+' | '.join(row)+' |')
print('\nV5 nolex fixed control: 78.43% official, 863,513 bytes; not an official-score-selected configuration. V15 and V27 mixed precision: no independent full-text dev improvement, no promoted runtime or official score.\n')
if body:
 best=max(body,key=lambda z:z[3]);original=max((z for z in body if z[1]<=1000000),key=lambda z:z[3]);print(f'Highest verified original ≤1 MB result: {original[0]}, {original[2]:.2f}% (unrounded {original[3]:.10f}%), {original[1]:,} raw bytes; Boundary {original[4]:.2f}%. Highest verified expanded-cap result so far: {best[0]}, {best[2]:.2f}% (unrounded {best[3]:.10f}%), {best[1]:,} raw bytes, Boundary {best[4]:.2f}%. Descriptive results, not retroactive official-score-based calibration.\n')
print('Under original 1 MB cap, V31 official displays 80.00% but unrounded macro Word F1 is 79.99910540899866%; strict >80.00% did not pass. V31-equivalent-fast is engineering-only (983,084 raw bytes, identical all 2,741 independent dev tokenizations and all seven official prediction digests, exact same score). Expanded floppy-disk cap passed: V36 80.14882598548589% unrounded, official display 80.15%, 90.23% Boundary F1, 1,396,843 raw bytes, zero exact normalized overlap, all 40,073 official examples actual standalone JS. 85% stretch was not achieved. V37 expected-Word-F1 decoder is a prepared independent-dev/audit-only alternative, deliberately not officially scored once V36 passed.\n')
print('Thai-run dev and full-text dev measure different scopes; do not compare these percentages directly. Official score uses all non-whitespace spans. Detailed artifact manifests, hashes, aggregate official results and audit proofs are in the corresponding experiment artifacts folders. No official test rows, per-set errors, predictions or training labels are committed.\n')
