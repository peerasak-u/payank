"""Generate exactly equivalent feature contribution removal from the original runtime."""
import json,pathlib
P=pathlib.Path(__file__).resolve().parent
GROUPS=json.loads((P/'feature-config.json').read_text())['groups']
def specialize(s,variant):
 drop=set(GROUPS[variant])
 if not drop:return s
 # position and x[k+j] calls: explicit namespace mapping, static only.
 first="let z=w(h(p,0));for(let j=0;j<6;j++)z+=w(h(x[k+j],j+1,p));"
 assert s.count(first)==1
 if any(j in drop for j in range(7)):
  terms=([ "w(h(p,0))" ]if 0 not in drop else [])+[f"w(h(x[k+{j}],{j+1},p))"for j in range(6)if j+1 not in drop]
  s=s.replace(first,'let z='+ ('+'.join(terms)or'0')+';')
 terms=['w(h(a,7))','w(h(b,8))','w(h(b,9,p))','w(h(a+(shape<<13),10))','w(h(b+(shape<<14),11))','w(h(b+(u<<14),12))','w(h(a+(u<<13),13))','w(h(prev,14,p))','w(h(next,15,p))','w(h(a+(l<<13),16))','w(h(a+(rr<<13),17))','w(h(b+(l<<14),18))','w(h(b+(rr<<14),19))','w(h(b+(bl<<14),20))']
 old='z+='+'+'.join(terms)+';';assert s.count(old)==1
 new=[v for j,v in enumerate(terms,7)if j not in drop];s=s.replace(old,('z+='+'+'.join(new)+';')if new else '')
 fl='z+=w(h(lv,21+(j-1)*2))+w(h(rv,22+(j-1)*2));';assert s.count(fl)==1
 if all(j in drop for j in range(21,31)):s=s.replace(fl,'')
 elif any(j in drop for j in range(21,31)):raise ValueError('single side group must be entire')
 pl='for(let q=0;q<pairs.length;q++)z+=w(h((Math.imul(L[pairs[q][0]],31)+R[pairs[q][1]])>>>0,31+q));';assert s.count(pl)==1
 if all(j in drop for j in range(31,41)):
  s=s.replace(pl,'')
  assert 'const L=new Uint32Array(5),R=new Uint32Array(5);'in s
  s=s.replace('const L=new Uint32Array(5),R=new Uint32Array(5);','').replace('L[j-1]=lv;R[j-1]=rv;','')
  s=s.replace('const pairs=[[0,0],[1,0],[0,1],[1,1],[2,1],[1,2],[2,2],[3,1],[1,3],[3,3]];','')
 elif any(j in drop for j in range(31,41)):raise ValueError('paired group must be entire')
 return s
