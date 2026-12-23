#!/usr/bin/env python3
"""trace-hot.py <x.trace.json> [topN]：列出 >50 ms 主執行緒長工作，並用 V8 取樣把時間歸到函式（自身時間）。只讀，不連網。"""
import json,sys,collections,bisect
f=sys.argv[1]; top=int(sys.argv[2]) if len(sys.argv)>2 else 12
ev=json.load(open(f)); ev=ev.get('traceEvents',ev) if isinstance(ev,dict) else ev
main={}
for e in ev:
    if e.get('name')=='thread_name' and e['args'].get('name')=='CrRendererMain': main[(e['pid'],e['tid'])]=0
for e in ev:
    k=(e.get('pid'),e.get('tid'))
    if k in main and e.get('ph')=='X': main[k]+=e.get('dur',0)
mt=max(main,key=main.get) if main else None
marks=sorted((e['ts'],e['name']) for e in ev if str(e.get('name','')).startswith('bench:'))
tasks=[(e['ts'],e.get('dur',0)) for e in ev if e.get('ph')=='X' and (e.get('pid'),e.get('tid'))==mt and e['name'] in('RunTask','ThreadControllerImpl::RunTask') and e.get('dur',0)>50000]
t0=marks[0][0] if marks else min(e['ts'] for e in ev if e.get('ts'))
print('主執行緒',mt,'長工作',len(tasks),'合計 ms',round(sum(d for _,d in tasks)/1000))
for ts,n in marks: print('  mark',round((ts-t0)/1000),n)
# V8 profile
nodes={}; samples=[]
start={}
for e in ev:
    if e.get('name')=='Profile': start[e.get('id')]=(e['args']['data']['startTime'],e['pid'],e['tid'])
cur=dict((k,v[0]) for k,v in start.items())
for e in sorted((x for x in ev if x.get('name')=='ProfileChunk'),key=lambda x:x['ts']):
    i=e.get('id'); s=start.get(i)
    if not s or (s[1],s[2])!=mt: continue
    d=e['args']['data']; cp=d.get('cpuProfile',{})
    for n in cp.get('nodes',[]): nodes[(i,n['id'])]=(n['callFrame'],n.get('parent'))
    for sid,dt in zip(cp.get('samples',[]),d.get('timeDeltas',[])): cur[i]+=dt; samples.append((cur[i],dt,(i,sid)))
print('取樣',len(samples))
def name(k):
    c=nodes[k][0]; u=c.get('url','').split('/')[-1]; return f"{c.get('functionName') or '(匿名)'} {u}:{c.get('lineNumber',0)+1}:{c.get('columnNumber',0)+1}"
samples.sort(); T=[s[0] for s in samples]
def agg(a,b,label):
    self_=collections.Counter(); incl=collections.Counter()
    for t,dt,k in samples[bisect.bisect_left(T,a):bisect.bisect_right(T,b)]:
        if k not in nodes: continue
        self_[name(k)]+=dt; seen=set()
        while k in nodes:
            n=name(k)
            if n not in seen: incl[n]+=dt; seen.add(n)
            p=nodes[k][1]; k=(k[0],p) if p else None
    print('==',label); 
    print('  自身:'); [print(f'   {v/1000:8.0f} ms  {n}') for n,v in self_.most_common(top)]
    print('  含子呼叫:'); [print(f'   {v/1000:8.0f} ms  {n}') for n,v in incl.most_common(top+8)]
for ts,d in sorted(tasks,key=lambda x:-x[1])[:8]: print(f'  長工作 {d/1000:.0f} ms @ {(ts-t0)/1000:.0f} ms')
for ts,d in sorted(tasks,key=lambda x:-x[1])[:2]: agg(ts,ts+d,f'最長工作 {d/1000:.0f} ms @ {(ts-t0)/1000:.0f}')
for (a,na),(b,nb) in zip(marks,marks[1:]):
    if 'click' in na and 'ready' in nb: agg(a,b,f'{na} → {nb} {(b-a)/1000:.0f} ms')
