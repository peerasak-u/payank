import json,pathlib
P=pathlib.Path(__file__).resolve().parent
ARMS=json.loads((P/'feature-config.json').read_text())['arms']
def specialize(s,variant):
 c=ARMS[variant]
 # Runtime still evaluates each of all 41 original namespaces.
 old='return(k^(k>>>16))&MASK'
 assert s.count(old)==1
 if variant=='all41':return s
 s=s.replace('const MASK=(1<<18)-1;',f"const MASK={c['H']}-1;")
 lo=(1<<c['structural'])-1;hi=(1<<c['literal'])-1
 s=s.replace(old,f"return ns<21?(k^(k>>>16))&{lo}:((k^(k>>>16))&{hi})+{c['offset']}")
 return s
