import json
for r in json.load(open('cases.json')):
 print(r['id'], ' '.join(k+'='+repr(v) for k,v in r.items() if k not in ('evidence','id')))
 print(' '.join('/'.join(v[:3])+'/'+repr(v[3]) for v in r['evidence']))
