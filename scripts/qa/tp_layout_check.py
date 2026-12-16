#!/usr/bin/env python3
"""
鄉鎮檔案版面檢查（本機開發用，不進正式 bundle）：用 agent-browser 開 dev server，
視窗 × 鄉鎮（預設 1440x900、1280x720、1106x835、1024x768、820x1180 與手機 390x844；松山、埔里、萬榮）。
全程真實滑鼠點擊（先 elementFromPoint 確認命中；不用 eval click／鍵盤代替），按鈕用 data-tp 屬性或 CSS 類別定位，三語都能跑。

桌機（寬 > 767）斷言：
  - 元件（檔案面板、切換列、工具列、時間軸、比例尺、標題、rail）互不重疊；左側地方輪廓面板已收起
  - 三顆六角格按鈕命中自己；鄉鎮 bbox 投影後完整在視窗內，且不被面板／切換列遮住
  - 檔案內任何文字的左右緣不超出 body 內距；雷達 SVG 每段文字的 bbox 不超出 viewBox
  - 流程：開檔案→三個六角格→相似鄉鎮→回地方輪廓（左側面板內容與開檔案前完全相同）；再開後 rail 六角形與 Esc 也能離開
手機（寬 <= 767）斷言：進入檔案、三個六角格、相似鄉鎮、返回；檔案在抽屜最上面、原面板內容收起、返回後原內容還原。

用法：python3 scripts/qa/tp_layout_check.py [--url http://localhost:3731] [--viewports 1106x835,...] [--towns 松山,埔里] [--lang zh-TW|en|ja] [--light] [--shots DIR]
"""
import argparse, json, subprocess, sys, time

TOWNS = {"松山": ("松山區", 121.5775, 25.0500, 12.5), "埔里": ("埔里鎮", 120.9670, 23.9640, 11), "萬榮": ("萬榮鄉", 121.3300, 23.7000, 10), "池上": ("池上鄉", 121.2200, 23.1200, 11), "中山": ("中山區", 121.5330, 25.0640, 13), "蘭嶼": ("蘭嶼鄉", 121.5450, 22.0300, 11.5), "阿里山": ("阿里山鄉", 120.8000, 23.5100, 10), "芳苑": ("芳苑鄉", 120.3350, 23.9600, 11.5), "大安": ("大安區", 121.5440, 25.0260, 12.5), "秀林": ("秀林鄉", 121.6200, 24.1500, 9.5), "大埤": ("大埤鄉", 120.4200, 23.6450, 12.5)}
ARGS = "--enable-unsafe-swiftshader,--use-gl=angle,--use-angle=swiftshader,--ignore-gpu-blocklist,--enable-webgl"
ap = argparse.ArgumentParser()
ap.add_argument("--url", default="http://localhost:3731")
ap.add_argument("--session", default="tpcheck")
ap.add_argument("--viewports", default="1440x900,1280x720,1106x835,1024x768,820x1180,390x844")
ap.add_argument("--towns", default="松山,埔里,萬榮")
ap.add_argument("--lang", default="zh-TW")
ap.add_argument("--light", action="store_true", help="淺色底圖")
ap.add_argument("--shots", default="", help="截圖資料夾（空＝不截圖）")
ap.add_argument("--env", action="store_true", help="另截一張捲到「環境與災害」段的圖")
ap.add_argument("--bottom", action="store_true", help="另截一張檔案捲到底的圖")
ap.add_argument("--focus", default="", help="逗號分隔的段落 id（如 population,work）：展開該段的收合、捲到上緣、等圖表載入後截圖，並檢查圖表有畫出、沒有載入失敗")
ap.add_argument("--sections", action="store_true", help="章節跳轉：真滑鼠點章節列的「環境與災害」，驗證該段捲到上緣；桌機另分段捲動截圖（每張一頁高）")
ap.add_argument("--selftest", action="store_true", help="自我檢驗：故意把 body 右內距加大 150px，應該偵測到文字超出（應出現 FAIL）")
ap.add_argument("--cjk", action="store_true", help="英日文介面殘留中文掃描：逐一切換輪廓卡各大類、展開鄉鎮檔案各段，列出畫面文字與 title／aria-label 內仍含中文的字串（en 不得有任何漢字；底圖地名不算）")
ap.add_argument("--notes", action="store_true", help="搭配 --focus：驗說明鈕預設全收合，點開後全展開，並多拍一張展開圖")
ap.add_argument("--profiles", default="public/geo/h3_territory/town_profiles_20261222.json")
opt = ap.parse_args()

def ab(*a, timeout=90):
    r = subprocess.run(["agent-browser", "--session", opt.session, "--args", ARGS, *a], capture_output=True, text=True, timeout=timeout)
    return (r.stdout or "").strip()

def ev(js):
    out = ab("eval", js)
    try: return json.loads(out)
    except Exception: return out

VIS = "(x=>{const r=x.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(x).visibility!=='hidden'})"
failures = []
CJK_ACC = {}

def click_el(expr, what, pause=1.0):
    """expr：回傳元素的 JS 表達式（可用 V 判斷可見）。真實滑鼠：先確認 elementFromPoint 命中才點"""
    js = ("(()=>{const V=%s;const b=%s;if(!b)return {nf:true};b.scrollIntoView({block:'center',inline:'nearest'});const r=b.getBoundingClientRect();"
          "const x=Math.round(r.x+r.width/2),y=Math.round(r.y+r.height/2);const h=document.elementFromPoint(x,y);"
          "return {x,y,hit:h===b||b.contains(h),top:h?(h.tagName+'.'+String(h.className&&h.className.baseVal!==undefined?h.className.baseVal:h.className).slice(0,40)):null}})()") % (VIS, expr)
    r = ev(js)
    if not isinstance(r, dict) or r.get("nf"):
        failures.append(f"找不到 {what}"); return False
    if not r["hit"]:
        failures.append(f"點不到 {what}：座標 ({r['x']},{r['y']}) 打到 {r['top']}"); return False
    ab("mouse", "move", str(r["x"]), str(r["y"])); ab("mouse", "down"); ab("mouse", "up")
    time.sleep(pause); return True

def q(sel, idx=0): return "[...document.querySelectorAll(%s)].filter(V)[%d]" % (json.dumps(sel), idx)
def qlast(sel): return "[...document.querySelectorAll(%s)].filter(V).pop()" % json.dumps(sel)
RAIL = "(()=>{const bs=[...document.querySelectorAll('svg.lucide-hexagon')].map(s=>s.closest('button')).filter(b=>b&&b.getBoundingClientRect().x>=0&&b.getBoundingClientRect().x<60);return bs[0]})()"
def shot(name):
    if opt.shots: ab("screenshot", f"{opt.shots}/{name}.png")

# ── 桌機量測 ─────────────────────────────────────────────────────
MEASURE = """(()=>{
 const R=(e)=>{if(!e)return null;const r=e.getBoundingClientRect();return r.width&&r.height?{x:r.x,y:r.y,w:r.width,h:r.height,r:r.right,b:r.bottom}:null};
 const vis=(e)=>e&&getComputedStyle(e).visibility!=='hidden';
 const btn=(re)=>[...document.querySelectorAll('button')].find(b=>re.test((b.innerText||'')+(b.getAttribute('aria-label')||'')));
 const union=(rs)=>{rs=rs.filter(Boolean);if(!rs.length)return null;const x=Math.min(...rs.map(r=>r.x)),y=Math.min(...rs.map(r=>r.y)),r=Math.max(...rs.map(r=>r.r)),b=Math.max(...rs.map(r=>r.b));return {x,y,w:r-x,h:b-y,r,b}};
 const prof=document.querySelector('.territory-profile');
 const toolbar=union([/即時|Live|リアル/,/歷史|History|過去/,/底圖|Base|ベース/,/AI/,/登入|Sign in|ログイン/].map(re=>R(btn(re))));
 const play=btn(/播放|暫停|Play|Pause|再生|一時停止/);
 const timebar=union([R(play),R(document.querySelector('[role=slider]'))]);
 const scale=[...document.querySelectorAll('div,span')].filter(e=>/^1:[0-9.]+[KMk]?$/.test((e.innerText||'').trim())&&e.children.length===0).map(e=>R(e.parentElement))[0]||null;
 const title=[...document.querySelectorAll('div,span,h1')].filter(e=>(e.innerText||'').trim().startsWith('Mini Taiwan Pulse')&&e.children.length<4).map(R).filter(Boolean).sort((a,b)=>a.w*a.h-b.w*b.h)[0]||null;
 const rail={x:0,y:0,w:56,h:innerHeight,r:56,b:innerHeight};
 const leftPanel=document.querySelector('[data-boot-part=panel]');
 const layers=[...document.querySelectorAll('[data-tp^=layer-]')].filter(b=>b.closest('.tp-mapbar')).map(b=>{const r=b.getBoundingClientRect();const x=r.x+r.width/2,y=r.y+r.height/2;const h=document.elementFromPoint(x,y);return {t:b.innerText.trim(),hit:h===b||b.contains(h)}});
 // 文字不超出 body 內距（用 Range 量文字實際範圍）
 const body=document.querySelector('.territory-profile .tp-body');const over=[];
 if(body){const br=body.getBoundingClientRect(),cs=getComputedStyle(body);const cl=br.left+parseFloat(cs.paddingLeft)-0.6,cr=br.left+body.clientWidth-parseFloat(cs.paddingRight)+0.6;
  const walker=document.createTreeWalker(body,NodeFilter.SHOW_TEXT);let n;
  while(n=walker.nextNode()){if(!n.textContent.trim())continue;const el=n.parentElement;if(!el||el.closest('svg')||getComputedStyle(el).visibility==='hidden')continue;const rg=document.createRange();rg.selectNodeContents(n);const rs=[...rg.getClientRects()].filter(r=>r.width>0&&r.height>0);
   for(const r of rs){if(r.left<cl||r.right>cr){over.push((n.textContent.trim().slice(0,24))+' ['+Math.round(r.left-cl)+','+Math.round(r.right-cr)+']');break}}}}
 // 雷達 SVG 文字 bbox 不超出 viewBox
 const radarOver=[];const svg=document.querySelector('.territory-profile svg.territory-radar');
 if(svg){const vb=svg.viewBox.baseVal;svg.querySelectorAll('text').forEach(t=>{const b=t.getBBox();if(b.x<-0.5||b.y<-0.5||b.x+b.width>vb.width+0.5||b.y+b.height>vb.height+0.5)radarOver.push((t.textContent||'').trim().slice(0,20)+' '+Math.round(b.x)+','+Math.round(b.x+b.width)+'/'+Math.round(vb.width))})}
 return {vw:innerWidth,vh:innerHeight,prof:R(prof),bar:R(document.querySelector('.tp-mapbar')),toolbar,timebar,scale,title,rail,leftPanelHidden:!leftPanel||!vis(leftPanel),layers,over,radarOver}})()"""

def bbox_px(bbox):
    return ev("(()=>{const m=window.__map;const a=m.project([%f,%f]),b=m.project([%f,%f]);return {x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),r:Math.max(a.x,b.x),b:Math.max(a.y,b.y)}})()" % (bbox[0], bbox[3], bbox[2], bbox[1]))

def inter(a, b):
    if not a or not b: return False
    return min(a["r"], b["r"]) - max(a["x"], b["x"]) > 1 and min(a["b"], b["b"]) - max(a["y"], b["y"]) > 1

def check_desktop(bbox):
    time.sleep(2.2)
    m = ev(MEASURE)
    if not isinstance(m, dict): return ["量測失敗：%s" % m]
    probs = []
    comps = {k: m[k] for k in ("prof", "bar", "toolbar", "timebar", "scale", "title", "rail") if m.get(k)}
    names = list(comps)
    for i in range(len(names)):
        for j in range(i + 1, len(names)):
            if inter(comps[names[i]], comps[names[j]]): probs.append(f"重疊 {names[i]}×{names[j]}")
    if not m["leftPanelHidden"]: probs.append("左側地方輪廓面板未收起")
    if len(m["layers"]) > 5: probs.append(f"六角格捷徑超過特色數上限 {len(m['layers'])}")
    for l in m["layers"]:
        if not l["hit"]: probs.append(f"按鈕「{l['t']}」點不到")
    bb = bbox_px(bbox)
    if isinstance(bb, dict):
        if bb["x"] < -2 or bb["y"] < -2 or bb["r"] > m["vw"] + 2 or bb["b"] > m["vh"] + 2: probs.append("鄉鎮超出視窗 %s" % {k: round(v) for k, v in bb.items()})
        for n in ("prof", "bar", "toolbar", "timebar", "scale", "title"):
            if inter(bb, comps.get(n)): probs.append(f"鄉鎮被 {n} 遮住")
    for o in m["over"][:6]: probs.append("文字超出內距 " + o)
    for o in m["radarOver"][:6]: probs.append("雷達文字超出 viewBox " + o)
    return probs

PANEL_TEXT = "(document.querySelector('[data-boot-part=panel]')||document.querySelector('[data-testid=mobile-territory-panel]')||document.body).innerText"

CJK_JS = ("(()=>{const out=new Set();const R=/[\\u3400-\\u9fff]/;"
          "const root=document.querySelector('.territory-card,.territory-profile')||document.body;"
          "const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){const t=n.textContent.trim();if(t&&R.test(t)&&!n.parentElement.closest('canvas,script,style'))out.add('T:'+t.slice(0,80))}"
          "root.querySelectorAll('[title],[aria-label],[alt]').forEach(e=>{for(const a of ['title','aria-label','alt']){const v=e.getAttribute(a);if(v&&R.test(v))out.add(a+':'+v.slice(0,80))}});"
          "return [...out]})()")

def cjk_scan(tag, acc):
    r = ev(CJK_JS)
    if isinstance(r, list): acc.setdefault(tag, set()).update(r)
    else: acc.setdefault(tag, set()).add("SCAN-ERR " + str(r)[:80])

def cjk_card(tn, acc):
    """輪廓卡：逐一切換各大類（.territory-ic 為卡片外的大類鈕）並展開所有收合"""
    ev("(()=>{document.querySelectorAll('.territory-card button[aria-expanded=false]').forEach(b=>b.click());return 1})()"); time.sleep(0.6)
    cjk_scan(f"{tn} 卡片", acc)
    n = ev("document.querySelectorAll('.territory-ic').length") or 0
    for i in range(int(n) if isinstance(n, int) else 0):
        ev("(()=>{const b=[...document.querySelectorAll('.territory-ic')].filter(x=>x.getBoundingClientRect().width>0)[%d];b&&b.click();return 1})()" % i); time.sleep(0.7)
        ev("(()=>{document.querySelectorAll('.territory-card button[aria-expanded=false]').forEach(b=>b.click());return 1})()"); time.sleep(0.4)
        cjk_scan(f"{tn} 卡片/大類{i}", acc)
    cjk_scan(f"{tn} 面板", acc)

def setup_territory(mobile):
    if opt.light:
        click_el("[...document.querySelectorAll('button')].find(b=>/底圖|Base ?map|ベースマップ/i.test((b.getAttribute('aria-label')||'')+(b.title||'')+(b.innerText||'')))", "底圖選單")
        click_el("[...document.querySelectorAll('button')].find(b=>/^(淡色|Light|ライト)/i.test((b.innerText||'').trim()))", "淡色底圖", pause=6)
    if mobile:
        click_el("[...document.querySelectorAll('button')].find(b=>/圖層與搜尋|layers? (and|&) search|レイヤーと検索/i.test((b.getAttribute('aria-label')||'')+(b.innerText||'')))", "展開抽屜", pause=2)
        click_el("[...document.querySelectorAll('button')].find(b=>/地方輪廓|Place profiles|地域プロフィール/i.test((b.innerText||'')))", "抽屜：地方輪廓", pause=3)
    else:
        click_el(RAIL, "rail 六角形", pause=3)
    click_el(q(".territory-seg button", 1), "鄉鎮單位")
    click_el(qlast(".territory-ic"), "狀態大類")
    click_el(qlast(".territory-it"), "公共運輸")

def pick_town(name, lng, lat, z, mobile):
    ev("window.__map.jumpTo({center:[%f,%f],zoom:%f});1" % (lng, lat, z)); time.sleep(3.5)
    p = ev("(()=>{const p=window.__map.project([%f,%f]);return {x:Math.round(p.x),y:Math.round(p.y)}})()" % (lng, lat))
    ab("mouse", "move", str(p["x"]), str(p["y"])); ab("mouse", "down"); ab("mouse", "up"); time.sleep(3)

def flow_layers(tag, rows_flow):
    for k in ("pop", "transit", "hazard"):
        click_el(q(f"[data-tp=detail-map-{k}]"), f"六角格 {k}", pause=2.5)
        pr = ev("[...document.querySelectorAll('[data-tp^=detail-map-][aria-pressed=true]')].map(b=>b.dataset.tp).join(',')")
        rows_flow.append(f"{k}:" + ("OK" if f"detail-map-{k}" in str(pr) else f"NG({pr})"))
        shot(f"{tag}_{k}")

def main():
    profiles = json.load(open(opt.profiles))["towns"]
    rows = []
    ab("close")
    for vp in opt.viewports.split(","):
        vw, vh = (int(x) for x in vp.split("x"))
        mobile = vw <= 767
        ab("set", "viewport", str(vw), str(vh))
        ab("open", opt.url + "/?lang=" + opt.lang); time.sleep(14)
        ab("set", "viewport", str(vw), str(vh)); time.sleep(2)
        setup_territory(mobile)
        for tn in opt.towns.split(","):
            name, lng, lat, z = TOWNS[tn]
            code = next(c for c, t in profiles.items() if t["tw"] == name and (tn not in ("中山", "大安") or t["co"] == "臺北市"))
            bbox = profiles[code]["bbox"]
            if mobile and tn != opt.towns.split(",")[0]:  # 返回後抽屜仍展開、蓋住地圖中心，換鄉鎮要重開頁面
                ab("open", "about:blank"); ab("open", opt.url + "/?lang=" + opt.lang); time.sleep(14); setup_territory(mobile)
            pick_town(name, lng, lat, z, mobile)
            before_panel = ev(PANEL_TEXT)
            shot(f"{opt.lang}_{vp}_{tn}_輪廓卡")
            if opt.cjk: cjk_card(tn, CJK_ACC)
            label = f"{vp} {tn}"
            tag = f"{opt.lang}{'_light' if opt.light else ''}_{vp}_{tn}"
            if not click_el(q("[data-tp=open]"), f"{tn} 開檔案", pause=9):
                rows.append({"label": label + " 開檔案失敗", "probs": failures[-1:]}); continue
            flow, probs = [], []
            got = ev("document.querySelector('.tp-title')?.innerText||''")
            if opt.lang == "zh-TW" and name not in str(got): probs.append(f"開錯鄉鎮：要 {name}，畫面是 {got}")
            if not mobile:
                if opt.selftest: ev("(()=>{const s=document.createElement('style');s.textContent='.tp-body{padding-right:150px !important}';document.head.appendChild(s);return 1})()")
                probs += check_desktop(bbox)
            else:
                st = ev("(()=>{const sheet=document.querySelector('.territory-profile');const seg=document.querySelector('.territory-seg');const sr=seg&&seg.getBoundingClientRect();const hidden=!seg||getComputedStyle(seg).visibility==='hidden'||!sr.height;const pr=sheet.getBoundingClientRect();return {hidden,profTop:Math.round(pr.top),vh:innerHeight}})()")
                if not (isinstance(st, dict) and st.get("hidden")): probs.append(f"原面板內容未收起 {st}")
                shot(f"{tag}_檔案頂端")
            if opt.cjk:
                ev("(()=>{document.querySelectorAll('.territory-profile button[aria-expanded=false]').forEach(b=>b.click());return 1})()"); time.sleep(2)
                cjk_scan(f"{tn} 檔案", CJK_ACC)
            flow_layers(tag, flow)
            if opt.env:
                ev("(()=>{const h=document.getElementById('tp-h-hazard');const b=document.querySelector('.tp-body');if(h&&b){b.scrollTo({top:h.offsetTop-b.offsetTop-8});if(innerWidth<768)h.scrollIntoView({block:'start'})}return 1})()"); time.sleep(1.5); shot(f"{tag}_環境段")
                ev("(()=>{const b=document.querySelector('.tp-body');b&&b.scrollTo({top:0});return 1})()")
            if opt.bottom:
                ev("(()=>{const b=document.querySelector('.tp-body')||document.querySelector('.territory-profile');b.scrollTo({top:1e5});return 1})()"); time.sleep(1.5); shot(f"{tag}_下半")
                ev("(()=>{const b=document.querySelector('.tp-body');b&&b.scrollTo({top:0});return 1})()")
            if opt.focus:
                if mobile:  # 抽屜要拉到最高一階（full）才會捲動：再點一次把手（半高→全高）
                    click_el("[...document.querySelectorAll('button')].find(b=>/圖層與搜尋|layers? (and|&) search|レイヤーと検索/i.test((b.getAttribute('aria-label')||'')+(b.innerText||'')))", "抽屜拉到最高", pause=2)
                for sid in opt.focus.split(","):
                    ev("(()=>{const e=document.getElementById('tp-s-%s');if(e)e.querySelectorAll('button[aria-expanded=false]:not([data-tp=note-toggle])').forEach(b=>b.click());return !!e})()" % sid); time.sleep(0.8)
                    SC = "const sc=(e)=>{let p=e.parentElement;while(p&&p!==document.body&&!/(auto|scroll)/.test(getComputedStyle(p).overflowY))p=p.parentElement;return p&&p!==document.body?p:document.scrollingElement};"
                    if mobile: click_el(q(f"[data-tp=nav-{sid}]"), f"章節列 {sid}", pause=1.5)  # 手機面板是底部抽屜：先用章節列的真實點擊跳段，再在抽屜裡捲到該段上緣
                    ev("(()=>{%s const e=document.getElementById('tp-s-%s');if(!e)return 0;const p=sc(e);const pr=p===document.scrollingElement?{top:0}:p.getBoundingClientRect();p.scrollTop+=e.getBoundingClientRect().top-pr.top-4;return 1})()" % (SC, sid)); time.sleep(3.0)
                    shot(f"{tag}_{sid}_收合")
                    if opt.notes:  # 說明預設收合：點開該段所有說明鈕再拍一張，並確認 aria-expanded 變 true
                        nb = ev("(()=>{const e=document.getElementById('tp-s-%s');const bs=e?[...e.querySelectorAll('[data-tp=note-toggle]')]:[];const before=bs.filter(b=>b.getAttribute('aria-expanded')==='true').length;bs.forEach(b=>b.click());return {n:bs.length,before}})()" % sid); time.sleep(0.8)
                        na = ev("(()=>{const e=document.getElementById('tp-s-%s');return e?[...e.querySelectorAll('[data-tp=note-toggle]')].filter(b=>b.getAttribute('aria-expanded')==='true').length:-1})()" % sid)
                        flow.append(f"說明{sid}:{nb}→{na}")
                        if not isinstance(nb, dict) or nb.get("before") != 0 or na != nb.get("n"): probs.append(f"說明鈕預設應全收合、點開後全展開：{nb}→{na}")
                        shot(f"{tag}_{sid}_展開")
                    ev("(()=>{%s const e=document.getElementById('tp-s-%s');if(!e)return 0;const p=sc(e);p.scrollTop+=Math.round((p===document.scrollingElement?innerHeight:p.clientHeight)*0.6);return 1})()" % (SC, sid)); time.sleep(1.2)
                    shot(f"{tag}_{sid}_下")
                    ev("(()=>{%s const e=document.getElementById('tp-s-%s');if(!e)return 0;const p=sc(e);p.scrollTop+=Math.round((p===document.scrollingElement?innerHeight:p.clientHeight)*0.6);return 1})()" % (SC, sid)); time.sleep(3.0)
                    shot(f"{tag}_{sid}_下2")
                    # 沒捲到的圖位置仍顯示「載入中」是預期（進畫面才載入），所以只要求至少畫出一張圖
                    st = ev("(()=>{const e=document.getElementById('tp-s-%s');if(!e)return null;return {svg:e.querySelectorAll('.tp-block svg, .tp-spark svg, .tp-stack').length,err:e.querySelectorAll('[role=alert]').length,loading:e.querySelectorAll('.tp-detail [role=status]').length}})()" % sid)
                    flow.append(f"圖表{sid}:{st}")
                    if not isinstance(st, dict) or st.get("err") or (not st.get("svg") and sid in ("population", "work", "housing", "politics")): probs.append(f"圖表{sid} 載入異常 {st}")
            if opt.sections:
                ev("(()=>{const b=document.querySelector('.tp-body');b&&b.scrollTo({top:0});return 1})()")
                navs = ev("[...document.querySelectorAll('[data-tp^=nav-]')].map(b=>b.dataset.tp).join(',')")
                flow.append("章節列:" + str(navs))
                target = "nav-hazard" if "nav-hazard" in str(navs) else str(navs).split(",")[0]
                if click_el(q(f"[data-tp={target}]"), f"章節列 {target}", pause=2.5):
                    sid = target[4:]
                    off = ev("(()=>{const e=document.getElementById('tp-s-%s');const b=document.querySelector('.tp-body');if(!e)return null;const r=e.getBoundingClientRect();let sp=e.parentElement;while(sp&&sp!==document.body&&!/(auto|scroll)/.test(getComputedStyle(sp).overflowY)&&getComputedStyle(sp).position!=='fixed')sp=sp.parentElement;const br=(innerWidth<768?(sp&&sp!==document.body?sp.getBoundingClientRect():{top:0}):b.getBoundingClientRect());return Math.round(r.top-br.top)})()" % sid)
                    ok = isinstance(off, (int, float)) and -4 <= off <= 160
                    flow.append(f"跳轉{sid}:" + ("OK" if ok else f"NG(top差{off})"))
                    shot(f"{tag}_跳轉")
                if not mobile:
                    ev("(()=>{const b=document.querySelector('.tp-body');b&&b.scrollTo({top:0});return 1})()"); time.sleep(0.8)
                    dims = ev("(()=>{const b=document.querySelector('.tp-body');return {sh:b.scrollHeight,ch:b.clientHeight}})()")
                    if isinstance(dims, dict):
                        i, y = 0, 0
                        while True:
                            ev("(()=>{document.querySelector('.tp-body').scrollTo({top:%d});return 1})()" % y); time.sleep(1.0)
                            shot(f"{tag}_段{i:02d}")
                            if y + dims["ch"] >= dims["sh"] - 2 or i >= 12: break
                            i += 1; y += int(dims["ch"] * 0.85)
                    ev("(()=>{const b=document.querySelector('.tp-body');b&&b.scrollTo({top:0});return 1})()")
            before = ev("document.querySelector('.tp-title')?.innerText||''")
            if click_el(q("[data-tp=simlink]"), "相似鄉鎮", pause=4):
                after = ev("document.querySelector('.tp-title')?.innerText||''")
                flow.append("相似鄉鎮:" + ("OK" if before != after else "NG"))
            shot(f"{tag}_相似鄉鎮後")
            click_el(q("[data-tp=back]"), "← 回地方輪廓", pause=2.5)
            after_panel = ev(PANEL_TEXT)
            back_ok = ev("!document.querySelector('.territory-profile')") is True and after_panel == before_panel
            flow.append("返回並還原:" + ("OK" if back_ok else "NG"))
            if not mobile:
                for how in ("rail", "esc"):
                    click_el(q("[data-tp=open]"), f"{tn} 再開檔案({how})", pause=6)
                    if how == "rail": click_el(RAIL, "rail 六角形(離開檔案)", pause=2.5)
                    else: ab("press", "Escape"); time.sleep(2.5)
                    ok = ev("!document.querySelector('.territory-profile')") is True and ev(PANEL_TEXT) == before_panel
                    flow.append(f"{how}離開:" + ("OK" if ok else "NG"))
            probs += [f for f in flow if "NG" in f]
            rows.append({"label": label, "probs": probs, "flow": flow})
    ab("close")
    bad = 0
    print("%-22s %-5s %s" % ("案例", "結果", "細節"))
    for r in rows:
        ok = not r["probs"]; bad += 0 if ok else 1
        print("%-22s %-5s %s" % (r["label"], "PASS" if ok else "FAIL", "; ".join(r["probs"]) or " ".join(r.get("flow", []))))
    for f in failures: print("點擊失敗:", f)
    if opt.cjk:
        left = {k: sorted(v) for k, v in CJK_ACC.items() if v}
        print("\nCJK 殘留（lang=%s）：%s" % (opt.lang, "無" if not left else ""))
        for k, v in left.items():
            for x in v: print("  [%s] %s" % (k, x))
        if opt.lang == "en" and left: bad += 1
    print(f"\n共 {len(rows)} 項，失敗 {bad} 項；點擊失敗 {len(failures)}")
    sys.exit(1 if bad or failures else 0)

if __name__ == "__main__":
    main()
