#!/usr/bin/env python3
"""
鄉鎮檔案版面檢查（本機開發用，不進正式 bundle）：用 agent-browser 開 dev server，
視窗 1440x900／1280x720／1106x835／1024x768 × 版面 A／B／C × 松山、埔里、萬榮：
全程真實滑鼠點擊（先 elementFromPoint 確認命中，不用 eval click／鍵盤代替），量各元件 boundingRect，
斷言：元件不互相重疊、三顆六角格按鈕命中自己、鄉鎮 bbox 投影後完整在可視區內且不被面板／切換列遮住。
用法：python3 scripts/qa/tp_layout_check.py [--url http://localhost:3731] [--session tpcheck] [--viewports 1106x835,...] [--towns 松山,埔里]
"""
import argparse, json, subprocess, sys, time

TOWNS = {"松山": ("松山區", 121.5775, 25.0500, 12.5), "埔里": ("埔里鎮", 120.9670, 23.9640, 11), "萬榮": ("萬榮鄉", 121.3300, 23.7000, 10)}
ARGS = "--enable-unsafe-swiftshader,--use-gl=angle,--use-angle=swiftshader,--ignore-gpu-blocklist,--enable-webgl"
ap = argparse.ArgumentParser()
ap.add_argument("--url", default="http://localhost:3731")
ap.add_argument("--session", default="tpcheck")
ap.add_argument("--viewports", default="1440x900,1280x720,1106x835,1024x768")
ap.add_argument("--towns", default="松山,埔里,萬榮")
ap.add_argument("--shots", default="", help="截圖資料夾（空＝不截圖）")
ap.add_argument("--lang", default="zh-TW")
ap.add_argument("--light", action="store_true", help="淺色底圖")
ap.add_argument("--layouts", default="b,a,c")
ap.add_argument("--profiles", default="public/geo/h3_territory/town_profiles_20261214.json")
opt = ap.parse_args()

def ab(*a, timeout=90):
    r = subprocess.run(["agent-browser", "--session", opt.session, "--args", ARGS, *a], capture_output=True, text=True, timeout=timeout)
    return (r.stdout or "").strip()

def ev(js):
    out = ab("eval", js)
    try: return json.loads(out)
    except Exception: return out

# 真實滑鼠：先量位置＋elementFromPoint 命中，命中才 move/down/up
FIND = """(()=>{const re=new RegExp(%s,'i');const els=[...document.querySelectorAll(%s)].filter(x=>{const r=x.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(x).visibility!=='hidden'});const b=els.find(x=>re.test((x.innerText||'')+' '+(x.getAttribute('aria-label')||'')+' '+(x.title||'')));if(!b)return {nf:true};b.scrollIntoView({block:'center',inline:'nearest'});const r=b.getBoundingClientRect();const x=Math.round(r.x+r.width/2),y=Math.round(r.y+r.height/2);const h=document.elementFromPoint(x,y);return {x,y,hit:h===b||b.contains(h),top:h?(h.tagName+'.'+String(h.className&&h.className.baseVal!==undefined?h.className.baseVal:h.className).slice(0,40)):null}})()"""
failures = []
def click(regex, sel="button", what=None, must_hit=True, pause=1.0):
    r = ev(FIND % (json.dumps(regex), json.dumps(sel)))
    if not isinstance(r, dict) or r.get("nf"):
        failures.append(f"找不到 {what or regex}"); return False
    if not r["hit"]:
        failures.append(f"點不到 {what or regex}：座標 ({r['x']},{r['y']}) 打到 {r['top']}")
        if must_hit: return False
    ab("mouse", "move", str(r["x"]), str(r["y"])); ab("mouse", "down"); ab("mouse", "up")
    time.sleep(pause); return True

MEASURE = """(()=>{
 const R=(e)=>{if(!e)return null;const r=e.getBoundingClientRect();return r.width&&r.height?{x:r.x,y:r.y,w:r.width,h:r.height,r:r.right,b:r.bottom}:null};
 const vis=(e)=>e&&getComputedStyle(e).visibility!=='hidden';
 const btn=(re)=>[...document.querySelectorAll('button')].find(b=>re.test((b.innerText||'')+(b.getAttribute('aria-label')||'')));
 const union=(rs)=>{rs=rs.filter(Boolean);if(!rs.length)return null;const x=Math.min(...rs.map(r=>r.x)),y=Math.min(...rs.map(r=>r.y)),r=Math.max(...rs.map(r=>r.r)),b=Math.max(...rs.map(r=>r.b));return {x,y,w:r-x,h:b-y,r,b}};
 const prof=document.querySelector('.territory-profile');
 const bar=document.querySelector('.tp-mapbar');
 const toolbar=union(['即時','歷史','底圖','AI','登入','語言'].map(k=>R(btn(new RegExp(k)))));
 const play=btn(/播放|暫停/);
 const timebar=union([R(play),R(document.querySelector('[role=slider][aria-label*=時間], input[type=range][aria-label*=時間]'))]);
 const scale=[...document.querySelectorAll('div,span')].filter(e=>/^1:[0-9.]+[KMk]?$/.test((e.innerText||'').trim())&&e.children.length===0).map(e=>R(e.parentElement))[0]||null;
 const title=[...document.querySelectorAll('div,span,h1')].filter(e=>(e.innerText||'').trim().startsWith('Mini Taiwan Pulse')&&e.children.length<4).map(R).filter(Boolean).sort((a,b)=>a.w*a.h-b.w*b.h)[0]||null;
 const rail=R(document.querySelector('[data-boot-part=rail]'))||{x:0,y:0,w:56,h:innerHeight,r:56,b:innerHeight};
 const leftPanel=document.querySelector('[data-boot-part=panel]');
 const layers=[...document.querySelectorAll('.tp-layer')].filter(b=>!b.closest('.tp-body')).map(b=>{const r=b.getBoundingClientRect();const x=r.x+r.width/2,y=r.y+r.height/2;const h=document.elementFromPoint(x,y);return {t:b.innerText.trim(),hit:h===b||b.contains(h),box:R(b)}});
 return {vw:innerWidth,vh:innerHeight,prof:R(prof),profHeader:R(document.querySelector('.territory-profile header')),bar:R(bar),toolbar,timebar,scale,title,rail,leftPanelHidden:!leftPanel||!vis(leftPanel),layers,
  tabs:[...document.querySelectorAll('.tp-tab')].length,zoom:window.__map.getZoom(),
  profBody:(()=>{const b=document.querySelector('.tp-body');return b?{sh:b.scrollHeight,ch:b.clientHeight}:null})()}})()"""

def bbox_px(bbox):
    return ev("(()=>{const m=window.__map;const a=m.project([%f,%f]),b=m.project([%f,%f]);return {x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),r:Math.max(a.x,b.x),b:Math.max(a.y,b.y)}})()" % (bbox[0], bbox[3], bbox[2], bbox[1]))

def inter(a, b):
    if not a or not b: return False
    return min(a["r"], b["r"]) - max(a["x"], b["x"]) > 1 and min(a["b"], b["b"]) - max(a["y"], b["y"]) > 1

def check(label, bbox):
    time.sleep(2.2)
    m = ev(MEASURE)
    probs = []
    if not isinstance(m, dict): return {"label": label, "probs": ["量測失敗：%s" % m]}, None
    comps = {k: m[k] for k in ("prof", "bar", "toolbar", "timebar", "scale", "title", "rail") if m.get(k)}
    names = list(comps)
    for i in range(len(names)):
        for j in range(i + 1, len(names)):
            if inter(comps[names[i]], comps[names[j]]): probs.append(f"重疊 {names[i]}×{names[j]}")
    if not m["leftPanelHidden"]: probs.append("左側地方輪廓面板未收起")
    for l in m["layers"]:
        if not l["hit"]: probs.append(f"按鈕「{l['t']}」點不到")
    if len(m["layers"]) != 3: probs.append(f"六角格按鈕數 {len(m['layers'])}")
    bb = bbox_px(bbox)
    if isinstance(bb, dict):
        if bb["x"] < -2 or bb["y"] < -2 or bb["r"] > m["vw"] + 2 or bb["b"] > m["vh"] + 2: probs.append("鄉鎮超出視窗 %s" % {k: round(v) for k, v in bb.items()})
        for n in ("prof", "bar", "toolbar", "timebar", "scale", "title"):
            if inter(bb, comps.get(n)): probs.append(f"鄉鎮被 {n} 遮住")
    return {"label": label, "probs": probs, "m": m, "bb": bb}, m

def main():
    profiles = json.load(open(opt.profiles))["towns"]
    rows = []
    ab("close")
    for vp in opt.viewports.split(","):
        vw, vh = vp.split("x")
        ab("set", "viewport", vw, vh)
        ab("open", opt.url + "/?lang=" + opt.lang + "&tplayout=b"); time.sleep(14)
        ab("set", "viewport", vw, vh); time.sleep(2)
        if opt.light:
            click("底圖|Basemap|ベースマップ", "button", "底圖選單"); click(r"^(淡色|Light|ライト)( |$)", "button", "淡色底圖", pause=6)
        click("地方輪廓|Place profiles|地域プロフィール", "button", "rail 六角形", pause=3)
        click(r"^(鄉鎮|Towns?|郷鎮)( |$)", ".territory-seg button", "鄉鎮單位")
        click(r"^(狀態|State|Local|地域現況)", ".territory-ic", "狀態大類")
        click(r"公共運輸|Public transport|公共交通", ".territory-it", "公共運輸")
        for tn in opt.towns.split(","):
            name, lng, lat, z = TOWNS[tn]
            code = next(c for c, t in profiles.items() if t["tw"] == name)
            bbox = profiles[code]["bbox"]
            ev("window.__map.jumpTo({center:[%f,%f],zoom:%f});1" % (lng, lat, z)); time.sleep(3.5)
            p = ev("(()=>{const p=window.__map.project([%f,%f]);return {x:Math.round(p.x),y:Math.round(p.y)}})()" % (lng, lat))
            ab("mouse", "move", str(p["x"]), str(p["y"])); ab("mouse", "down"); ab("mouse", "up"); time.sleep(3)
            if not click("看完整介紹|See full profile|詳しく見る", "button", f"{tn} 看完整介紹", pause=9): rows.append({"label": f"{vp} {tn} 開檔案失敗", "probs": failures[-1:]}); continue
            for lay in opt.layouts.split(","):
                click(f"^{lay}( |$)", ".tp-layoutpick-btn", f"版面 {lay.upper()}", pause=1.5)
                r, m = check(f"{vp} 版面{lay.upper()} {tn}", bbox)
                rows.append(r)
                if opt.shots: ab("screenshot", f"{opt.shots}/{lay.upper()}_{vp}_{tn}.png")
                if lay == "c":
                    # 分頁連動六角格（真實點擊）：交通→公車與鐵路
                    click(r"^交通( |$)", ".tp-tab[role=tab]", "C 交通分頁")
                    pressed = ev("[...document.querySelectorAll('.tp-layer[aria-pressed=true]')].filter(b=>!b.closest('.tp-body')).map(b=>b.innerText.trim()).join(',')")
                    if "公車" not in str(pressed): r["probs"].append(f"C 交通分頁沒連動六角格：{pressed}")
                    if opt.shots:
                        time.sleep(2); ab("screenshot", f"{opt.shots}/C_{vp}_{tn}_交通分頁.png")
                        click(r"^環境( |$)", ".tp-tab[role=tab]", "C 環境分頁", pause=3); ab("screenshot", f"{opt.shots}/C_{vp}_{tn}_環境分頁.png")
                    click(r"^總覽( |$)", ".tp-tab[role=tab]", "C 總覽分頁")
            # 六角格三顆按鈕真實點擊＋相似鄉鎮＋回地方輪廓（版面 C 之後切回 B 走一次）
            click(r"^b( |$)", ".tp-layoutpick-btn", "版面 B", pause=2)
            flow = []
            for k, re_ in (("人住在哪", "人住在哪"), ("公車與鐵路", "公車與鐵路"), ("災害潛勢", "災害潛勢")):
                click(re_, ".tp-layer", f"六角格 {k}", pause=2)
                pr = ev("[...document.querySelectorAll('.tp-layer[aria-pressed=true]')].filter(b=>!b.closest('.tp-body')).map(b=>b.innerText.trim()).join(',')")
                flow.append(f"{k}:{'OK' if k in str(pr) else 'NG(' + str(pr) + ')'}")
            before = ev("document.querySelector('.tp-title')?.innerText||''")
            click(".", ".tp-simlink", "相似鄉鎮", pause=4)
            after = ev("document.querySelector('.tp-title')?.innerText||''")
            flow.append("相似鄉鎮:" + ("OK" if before != after else "NG"))
            click("回地方輪廓|Back", ".tp-back", "← 回地方輪廓", pause=2.5)
            back = ev("(()=>{const p=document.querySelector('[data-boot-part=panel]');const r=p&&p.getBoundingClientRect();return {panelVisible:!!p&&getComputedStyle(p).visibility!=='hidden'&&r.width>0,profile:!!document.querySelector('.territory-profile')}})()")
            flow.append("回地方輪廓:" + ("OK" if isinstance(back, dict) and back.get("panelVisible") and not back.get("profile") else f"NG{back}"))
            # 再開一次：點 rail 六角形＝離開檔案回面板；再開、按 Esc 同效
            for how in ("rail", "esc"):
                click("看完整介紹|See full profile|詳しく見る", "button", f"{tn} 再開檔案({how})", pause=6)
                if how == "rail": click("地方輪廓|Place profiles|地域プロフィール", "button", "rail 六角形(離開檔案)", pause=2.5)
                else: ab("press", "Escape"); time.sleep(2.5)
                st = ev("(()=>{const p=document.querySelector('[data-boot-part=panel]');return {panel:!!p&&getComputedStyle(p).visibility!=='hidden',profile:!!document.querySelector('.territory-profile')}})()")
                flow.append(f"{how}離開檔案:" + ("OK" if isinstance(st, dict) and st.get("panel") and not st.get("profile") else f"NG{st}"))
            rows.append({"label": f"{vp} 真實滑鼠流程 {tn}", "probs": [] if all("NG" not in f for f in flow) else [f for f in flow if "NG" in f], "flow": flow})
    ab("close")
    # 輸出
    bad = 0
    print("%-26s %-6s %s" % ("案例", "結果", "細節"))
    for r in rows:
        ok = not r["probs"]; bad += 0 if ok else 1
        extra = r.get("flow") or ""
        print("%-26s %-6s %s" % (r["label"], "PASS" if ok else "FAIL", "; ".join(r["probs"]) or extra))
    for f in failures: print("點擊失敗:", f)
    print(f"\n共 {len(rows)} 項，失敗 {bad} 項；點擊失敗 {len(failures)}")
    sys.exit(1 if bad or failures else 0)

if __name__ == "__main__":
    main()
