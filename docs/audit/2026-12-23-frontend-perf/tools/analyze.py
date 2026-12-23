"""交錯 A/B 彙整：python3 -I analyze.py <samples.csv…>；中位數、範圍，與 base 同輪配對差"""
import csv,sys,collections,statistics as st
d=collections.defaultdict(dict)
for p in sys.argv[1:]:
    for r in csv.DictReader(open(p)):
        if r['iter']=='warmup' or r['value']=='': continue
        d[(r['scenario'],r['cache'],r['metric'],r['unit'])][(r['variant'],r['run_ts'],r['iter'])]=float(r['value'])
print('scenario,cache,metric,unit,variant,n,median,min,max,paired_n,paired_median_diff_vs_base,paired_min,paired_max,wins')
for k,v in sorted(d.items()):
    base={(t,i):x for (n,t,i),x in v.items() if n=='base'}
    for n in sorted({a[0] for a in v}):
        m={(t,i):x for (a,t,i),x in v.items() if a==n}; xs=list(m.values())
        df=[m[q]-base[q] for q in m if q in base] if n!='base' else []
        print(*k,n,len(xs),round(st.median(xs),1),round(min(xs),1),round(max(xs),1),len(df),*( [round(st.median(df),1),round(min(df),1),round(max(df),1),sum(z<0 for z in df)] if df else ['']*4),sep=',')
