import { createRequire } from "node:module";
const { chromium } = createRequire("<RUN>/workers/W2-bench/bench/x.js")("playwright-core");
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import os from "node:os";
const [,, name, dir, port] = process.argv; const S = path.dirname(new URL(import.meta.url).pathname);
const lock = JSON.parse(fs.readFileSync(process.env.LOCK)); const r2 = new Set(lock.entries.filter(e=>e.delivery==="r2").map(e=>e.path.slice(6)));
const T={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".geojson":"application/json",".svg":"image/svg+xml",".wasm":"application/wasm",".woff2":"font/woff2",".png":"image/png"};
const srv=http.createServer(async(q,s)=>{const p=decodeURIComponent(q.url.split("?")[0]);let f=path.join(dir,p==="/"?"index.html":p);
 if(!f.startsWith(dir))return s.writeHead(403).end();
 if(fs.existsSync(f)&&fs.statSync(f).isFile()){const b=fs.readFileSync(f);const h={"content-type":T[path.extname(f)]??"application/octet-stream","accept-ranges":"bytes"};const m=/bytes=(\d+)-(\d*)/.exec(q.headers.range??"");if(m){const a=+m[1],e=Math.min(m[2]?+m[2]:b.length-1,b.length-1);s.writeHead(206,{...h,"content-range":`bytes ${a}-${e}/${b.length}`});return s.end(b.subarray(a,e+1))}s.writeHead(200,h);return s.end(b)}
 if(r2.has(p)){try{const u=await fetch(lock.r2_base+p.slice(1),{headers:q.headers.range?{range:q.headers.range}:{}});const b=Buffer.from(await u.arrayBuffer());const h={"content-type":u.headers.get("content-type")??"application/octet-stream","accept-ranges":"bytes"};if(u.headers.get("content-range"))h["content-range"]=u.headers.get("content-range");s.writeHead(u.status,h);return s.end(b)}catch{return s.writeHead(502).end()}}
 s.writeHead(404).end()}).listen(+port,"127.0.0.1");
const ctx=await chromium.launch({executablePath:`${os.homedir()}/Library/Caches/ms-playwright/chromium-1228/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`,headless:true,args:["--use-angle=metal","--enable-gpu","--ignore-gpu-blocklist"]});
const page=await ctx.newPage({viewport:{width:1440,height:900},locale:"zh-TW",timezoneId:"Asia/Taipei"});
const out={name,errors:[],mapbox:{}, steps:{}};
const clean=t=>t.replace(/(access_token|apikey|token|key)=[^&\s"']+/gi,"$1=<REDACTED>").replace(/\b(pk|eyJ)[\w.\-]{20,}/g,"<REDACTED>").slice(0,220);
page.on("pageerror",e=>out.errors.push("PE "+clean(String(e)))); page.on("console",m=>{if(m.type()==="error")out.errors.push(clean(m.text()))});
page.on("response",r=>{const u=new URL(r.url());if(u.hostname.endsWith("mapbox.com")){const k=u.hostname+" "+r.status();out.mapbox[k]=(out.mapbox[k]??0)+1}});
await page.addInitScript(()=>{window.__long=[];new PerformanceObserver(l=>{for(const e of l.getEntries())window.__long.push(e.duration)}).observe({type:"longtask",buffered:true})});
const SRC=["tour-hotels","water-flood-extreme","fire-stations","airports"];
const settle=async()=>{await page.waitForFunction(()=>{const m=window.__map;return m&&!document.querySelector(".boot-screen")&&m.isStyleLoaded()&&m.areTilesLoaded()},null,{timeout:60000,polling:200}).catch(()=>out.errors.push("SETTLE TIMEOUT"));await page.waitForTimeout(3000)};
const dump=async k=>{const d=await page.evaluate(()=>{const s=window.__map.getStyle();const vis=s.layers.filter(l=>l.layout?.visibility!=="none"&&l.type!=="custom");const cnt={};for(const f of window.__map.queryRenderedFeatures())cnt[f.layer.id]=(cnt[f.layer.id]??0)+1;return{style:s.name,sources:Object.keys(s.sources).length,ids:s.layers.map(l=>l.id),vis:vis.map(l=>l.id),spec:JSON.stringify(s.layers),cnt}});fs.writeFileSync(`${S}/real-${name}-${k}.json`,JSON.stringify(d));out.steps[k]={style:d.style,sources:d.sources,layers:d.ids.length,visible:d.vis.length,rendered:Object.values(d.cnt).reduce((a,b)=>a+b,0)};await page.screenshot({path:`${S}/real-${name}-${k}.png`})};
const pick=async re=>{const sel=page.locator("select").filter({has:page.locator('option[value="satellite"]')});if(await sel.count()){await sel.first().selectOption(re.v)}else{await page.locator(`button[aria-label*="底圖"],button[title*="底圖"]`).first().click();await page.getByText(re.t,{exact:true}).first().click();await page.keyboard.press("Escape")}};
try{
 const t0=Date.now();await page.goto(`http://127.0.0.1:${port}/?debug&v=1&lng=121.53&lat=25.05&z=12&layers=tourHotels,waterFloodExtreme,fireStations,airports`);
 await page.waitForFunction(()=>window.__map&&!document.querySelector(".boot-screen")&&window.__map.isStyleLoaded(),null,{timeout:60000,polling:"raf"});out.ready=Date.now()-t0;
 await settle();out.longest=Math.round(Math.max(...await page.evaluate(()=>window.__long)));await dump("1-start");
 await page.evaluate(()=>{window.__long=[]});await pick({v:"satellite",t:process.env.SAT});await page.waitForTimeout(1500);await settle();out.switchLongest=Math.round(Math.max(0,...await page.evaluate(()=>window.__long)));await dump("2-satellite");
 await pick({v:"light",t:process.env.LIGHT});await page.waitForTimeout(1500);await settle();await dump("3-light");
 await pick({v:"black",t:process.env.BLACK});await page.waitForTimeout(1500);await settle();await dump("4-black");
}catch(e){out.fatal=clean(String(e));await page.screenshot({path:`${S}/real-${name}-fail.png`})}
out.errors=Object.entries(out.errors.reduce((a,e)=>(a[e]=(a[e]??0)+1,a),{}));console.log(JSON.stringify(out,null,1));await ctx.close();srv.close();process.exit(0);
