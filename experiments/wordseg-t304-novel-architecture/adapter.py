from pathlib import Path
s=Path('../rebuild/plain/b20-6101-ep4/runtime.mjs').read_text()
assert s.count('function Q(e,t){')==1 and s.count('let t=n.boundary(l.text),a=0;')==1
s=s.replace('function Q(e,t){','function Q(e,t,expert){').replace('let t=n.boundary(l.text),a=0;','let t=n.boundary(l.text),a=0;if(expert)t=expert(t,l.start,l.text);')
Path('runtime-adapter.mjs').write_text(s)
