// v4 tests (one-screen BI dashboard).
// usage: node test_dashboard.js page.html expected4.json live_new.csv live_stale.csv
const fs = require("fs");
const { JSDOM } = require("jsdom");
const [html, E, liveNew, liveStale] = [fs.readFileSync(process.argv[2], "utf8"), JSON.parse(fs.readFileSync(process.argv[3], "utf8")), fs.readFileSync(process.argv[4], "utf8"), fs.readFileSync(process.argv[5], "utf8")];
let fails = 0;
const fail = (m) => { fails++; if (fails <= 40) console.log("FAIL:", m); };
function load(query = "", fetchImpl = null) {
  const dom = new JSDOM(html, { url: "https://meeetppatel.github.io/ny-hospital-cost-quality/" + query, runScripts: "dangerously", pretendToBeVisual: true,
    beforeParse(w) { w.fetch = fetchImpl || (() => Promise.reject(new Error("blocked"))); } });
  const errs = []; dom.window.addEventListener("error", (e) => errs.push(e.message));
  return { dom, w: dom.window, d: dom.window.document, errs };
}
const txt = (d, sel) => (d.querySelector(sel) || { textContent: "" }).textContent;
const bad = /NaN|undefined|Infinity|\bnull\b|\[object/;
const near = (a, b, t) => a != null && b != null && Math.abs(a - b) <= t;
const REG = ["all", "nyc", "sub", "up"], VOL = [0, 250, 500, 1000], CON = ["all", "pn", "hf", "copd"];
const pctNum = s => { const m = s.replace("\u2212", "-").match(/(-?\+?[\d.]+)%/); return m ? Number(m[1].replace("+", "")) : NaN; };

// 1) numbers: every region x volume x condition, against Python, read from the rendered page
{
  const { w, d } = load(); let n = 0;
  for (const region of REG) for (const vol of VOL) for (const cond of CON) {
    const e = E[`${region}|${vol}|${cond}`], where = `${region}|${vol}|${cond}`;
    w.eval(`setState(${JSON.stringify({ region, vol, cond, stars: [], quad: null, h: null })})`);
    const kv = [...d.querySelectorAll("#kpis .kpi .v")].map(x => x.textContent);
    if (Number(kv[0]) !== e.n) fail(`${where}: KPI hospitals ${kv[0]} vs ${e.n}`);
    if (e.med != null && !near(pctNum(kv[1]), Math.round((e.med - 1) * 1000) / 10, 0.051)) fail(`${where}: KPI median ${kv[1]} vs ${(e.med - 1) * 100}`);
    const a = w.eval(`(()=>{const A=stats(F0());return {star:A.star.r,idx:A.idx.r,raw:A.raw.r}})()`);
    for (const f of ["star", "idx", "raw"]) if (e[f] != null && e.n >= 8 && !near(a[f], e[f], 0.0005)) fail(`${where}: ${f} ${a[f]} vs ${e[f]}`);
    if (e.star != null && e.n >= 8 && !kv[2].includes(((e.star < 0) ? "\u2212" : "") + Math.abs(e.star).toFixed(2))) fail(`${where}: KPI rating shows ${kv[2]} vs ${e.star.toFixed(2)}`);
    const bars = [...d.querySelectorAll("#bars g[role=button]")].map(g => g.getAttribute("aria-label"));
    for (const [s, [med, cnt]] of Object.entries(e.bars)) { const lab = bars.find(b => b.startsWith(s + " stars")); if (!lab) { fail(`${where}: bar ${s} missing`); continue; }
      if (!lab.includes(cnt + " hospitals") || !near(pctNum(lab), Math.round((med - 1) * 1000) / 10, 0.051)) fail(`${where}: bar ${s}: "${lab}" vs ${med} n=${cnt}`); }
    if (bars.length !== Object.keys(e.bars).length) fail(`${where}: ${bars.length} bars vs ${Object.keys(e.bars).length}`);
    for (const [q, cnt] of Object.entries(e.quad)) { const g = d.querySelector(`#scatter g[aria-label^="${w.eval("QUAD")[q]}"]`); if (e.n >= 3 && (!g || !g.getAttribute("aria-label").includes(": " + cnt + " hospitals"))) fail(`${where}: quadrant ${q} ${g && g.getAttribute("aria-label")} vs ${cnt}`); }
    if (e.n >= 3 && d.querySelectorAll("#scatter circle").length !== e.n) fail(`${where}: scatter points ${d.querySelectorAll("#scatter circle").length} vs ${e.n}`);
    if (d.querySelectorAll("#tbody tr").length !== e.n) fail(`${where}: table rows ${d.querySelectorAll("#tbody tr").length} vs ${e.n}`);
    w.eval(`setState({stars:[3,4], quad:"best"})`);
    if (Number(txt(d, "#kpis .kpi .v")) !== e.sub_n || d.querySelectorAll("#tbody tr").length !== e.sub_n) fail(`${where}: cross-filter 3-4 stars + best quadrant shows ${txt(d, "#kpis .kpi .v")} vs ${e.sub_n}`);
    if (e.sub_n && !near(pctNum(d.querySelectorAll("#kpis .kpi .v")[1].textContent), Math.round((e.sub_med - 1) * 1000) / 10, 0.051)) fail(`${where}: cross-filter median`);
    if (e.n >= 3 && d.querySelectorAll('#scatter circle[data-on="1"]').length !== e.sub_n) fail(`${where}: highlighted points vs cross-filter`);
    n++;
  }
  w.eval(`setState({region:"all",vol:500,cond:"all",stars:[],quad:null,h:null})`);
  if (txt(d, "#take") !== "Patient ratings track readmissions about twice as strongly as price does.") fail("headline: " + txt(d, "#take"));
  console.log("numbers vs python:", n, "slicer combinations (KPIs, r's, bars, quadrants, points, rows, and a cross-filter each)");
}

// 1b) boundary rule
{ const { w } = load(); if (!w.eval(`inBase({core:true,dis:500,readm:1,pn:1},500,"all") && !inBase({core:true,dis:499,readm:1},500,"all") && !inBase({core:true,dis:900,readm:1,pn:null},500,"pn")`)) fail("boundary / missing-measure rule"); console.log("boundary rule: checked"); }

// 2) interaction combinations
{
  const { w, d, errs } = load(); let n = 0;
  const starSets = [[], [3, 4], [1, 2], [2]], quads = [null, "best", "worst"], hs = [null, "330214"], sorts = [["m", 1], ["star", -1], ["name", 1], ["idx", 1], ["excess", 1]];
  for (const region of REG) for (const vol of VOL) for (const cond of CON) for (const stars of starSets) for (const quad of quads) for (const h of hs) {
    const [sort, dir] = sorts[n % sorts.length];
    w.eval(`setState(${JSON.stringify({ region, vol, cond, stars, quad, h, sort, dir })})`); n++;
    const where = `${region}/${vol}/${cond}/${stars}/${quad}/${h}/${sort}`;
    const all = d.querySelector("main").textContent;
    if (bad.test(all)) fail(`${where}: bad text "${all.match(bad)[0]}"`);
    if (d.querySelectorAll("#kpis .kpi").length !== 4) fail(`${where}: kpis`);
    const rows = d.querySelectorAll("#tbody tr").length, k0 = Number(txt(d, "#kpis .kpi .v"));
    if (rows !== k0) fail(`${where}: table rows ${rows} != KPI ${k0}`);
    const exp = w.eval("F0().filter(d=>passRating(d)&&passQuad(d)).length"); if (rows !== exp) fail(`${where}: rows ${rows} != filter ${exp}`);
    const base = w.eval("F0().length");
    if (base >= 3 && d.querySelectorAll("#scatter circle").length !== base) fail(`${where}: scatter shows ${d.querySelectorAll("#scatter circle").length} of ${base}`);
    if (base >= 3 && d.querySelectorAll('#scatter circle[data-on="1"]').length !== exp) fail(`${where}: highlighted ${d.querySelectorAll('#scatter circle[data-on="1"]').length} != ${exp}`);
    const pressed = [...d.querySelectorAll('#bars g[aria-pressed="true"]')].map(g => Number(g.getAttribute("aria-label")[0]));
    if (JSON.stringify(pressed.sort()) !== JSON.stringify(stars.filter(s => [...d.querySelectorAll("#bars g")].some(g => g.getAttribute("aria-label").startsWith(s + " stars"))).sort())) fail(`${where}: bar pressed ${pressed} vs ${stars}`);
    if (quad && base >= 3 && d.querySelector(`#scatter g[aria-pressed="true"]`) === null) fail(`${where}: quadrant not shown as pressed`);
    const barN = [...d.querySelectorAll("#bars g[role=button]")].map(g => { const L = g.getAttribute("aria-label"); return [Number(L[0]), Number(L.match(/, (\d+) hospitals/)[1])]; });
    for (const [st, cnt] of barN) { const want = w.eval(`F0().filter(passQuad).filter(d=>d.star===${st}).length`); if (cnt !== want) { fail(`${where}: bar ${st}\u2605 shows ${cnt}, quadrant-filtered data has ${want}`); break; } }
    if (stars.length && !/Rating:/.test(txt(d, "#chips"))) fail(`${where}: rating chip missing`);
    if (quad && !txt(d, "#chips").includes(w.eval("QUAD")[quad])) fail(`${where}: quadrant chip missing`);
    if (h && !txt(d, "#selStrip").includes(w.eval(`byCcn("${h}").name`))) fail(`${where}: selected strip missing`);
    if (h && w.eval(`F0().filter(d=>passRating(d)&&passQuad(d)).some(x=>x.ccn==="${h}")`) && !d.querySelector('#tbody tr[aria-selected="true"]')) fail(`${where}: selected row not highlighted`);
    const vals = [...d.querySelectorAll("#tbody tr")].map(tr => w.eval(`sortVal(byCcn("${tr.getAttribute("data-ccn")}"),"${cond !== "all" && sort === "excess" ? "m" : sort}")`)).filter(v => v != null);
    for (let i = 1; i < vals.length; i++) { const c = typeof vals[i] === "string" ? vals[i - 1].localeCompare(vals[i]) : vals[i - 1] - vals[i]; if (c * dir > 1e-12) { fail(`${where}: table not sorted by ${sort}`); break; } }
    if (cond !== "all" && /Excess/.test(txt(d, "#thead"))) fail(`${where}: excess column should hide for a single condition`);
    const q = new URL(w.location.href).searchParams;
    if ((q.get("region") || "all") !== region || Number(q.get("v") ?? 500) !== vol || (q.get("m") || "all") !== cond || (q.get("r") || "") !== stars.join(",") || (q.get("q") || null) !== quad || (q.get("h") || null) !== h) fail(`${where}: URL out of sync ${w.location.search}`);
  }
  if (errs.length) fail("script errors: " + errs.slice(0, 3).join(" | "));
  console.log("interaction combinations driven:", n);
}

// 3) clicks, keyboard, links, search, missing values
{
  const { w, d } = load();
  const click = el => el.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  click(d.querySelectorAll("#bars g[role=button]")[3]); if (w.eval("S.stars.join()") !== "4") fail("bar click should filter 4 stars");
  d.querySelectorAll("#bars g[role=button]")[3].dispatchEvent(new w.KeyboardEvent("keydown", { key: "Enter", bubbles: true })); if (w.eval("S.stars.length") !== 0) fail("Enter on bar should toggle off");
  click(d.querySelector('#scatter g[aria-label^="Paid less, fewer"]')); if (w.eval("S.quad") !== "best") fail("quadrant click");
  click(d.querySelector('#scatter g[aria-label^="Paid less, fewer"]')); if (w.eval("S.quad") !== null) fail("quadrant toggle off");
  click(d.querySelector("#tbody tr")); const sel = w.eval("S.h"); if (!sel || d.querySelectorAll('#scatter circle[r="7"]').length !== 1) fail("row click should select and ring the dot");
  click(d.querySelector("#thead th:nth-child(3) button")); if (w.eval("S.sort") !== "star") fail("header click sorts");
  w.eval(`setState({stars:[3],quad:"worst"})`); click([...d.querySelectorAll("#chips .clear")][0]); if (w.location.search !== "") fail("Clear all should reset: " + w.location.search);
  const t = w.eval(`DATA.find(x=>inBase(x)&&x.excess==null)`); if (t) { w.eval(`setState({h:"${t.ccn}"})`); const row = d.querySelector(`#tbody tr[data-ccn="${t.ccn}"]`); if (!row || !/n\/a$/.test(row.textContent.trim()) || !/not published/.test(txt(d, "#selStrip"))) fail("missing excess must read n/a / not published"); }
  const sh = load("?region=nyc&r=3,4&v=1000&m=hf&q=best&h=330214&s=star&d=-1");
  if (sh.w.eval("JSON.stringify([S.region,S.stars,S.vol,S.cond,S.quad,S.h,S.sort,S.dir])") !== JSON.stringify(["nyc", [3, 4], 1000, "hf", "best", "330214", "star", -1])) fail("shared link not restored");
  const bogus = load("?region=mars&r=9,x&v=7&m=zz&q=nope&h=1&s=evil&d=5"); if (bogus.w.eval("JSON.stringify(S)") !== JSON.stringify({ region: "all", stars: [], vol: 500, cond: "all", quad: null, h: null, sort: "m", dir: 1 })) fail("bad params not ignored: " + bogus.w.eval("JSON.stringify(S)"));
  const s = d.getElementById("search");
  s.value = "bellevue"; s.dispatchEvent(new w.Event("change")); if (!txt(d, "#selStrip").includes("Bellevue")) fail("search single");
  s.value = "zzzz"; s.dispatchEvent(new w.Event("change")); if (!/No hospital matches/.test(txt(d, "#searchErr"))) fail("search none");
  s.value = "mount sinai"; s.dispatchEvent(new w.Event("change")); if (!/match/.test(txt(d, "#searchErr"))) fail("search multi");
  w.eval(`setState({stars:[1]})`); s.value = "Nyu Langone Hospitals"; s.dispatchEvent(new w.Event("change")); if (w.eval("S.stars.length") !== 0 || !d.querySelector('#tbody tr[aria-selected="true"]')) fail("search should clear filters that hide the hospital");
  console.log("clicks, keyboard, sort, clear, missing values, links, search: checked");
}

// 3b) theme toggle: flips, relabels, and survives blocked storage
{
  const { w, d, errs } = load();
  const b = d.getElementById("themeBtn"), before = b.textContent;
  b.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  const t1 = d.documentElement.getAttribute("data-theme");
  if (!["dark", "light"].includes(t1) || b.textContent === before || !/Switch to/.test(b.getAttribute("aria-label"))) fail("theme toggle did not flip/relabel");
  b.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  if (d.documentElement.getAttribute("data-theme") === t1) fail("theme toggle did not flip back");
  const blocked = load("", null); blocked.w.Storage.prototype.setItem = () => { throw new Error("blocked"); };
  blocked.d.getElementById("themeBtn").dispatchEvent(new blocked.w.MouseEvent("click", { bubbles: true }));
  if (!blocked.d.documentElement.getAttribute("data-theme") || blocked.errs.length) fail("theme toggle must work when storage is blocked");
  if (errs.length) fail("theme errors: " + errs.join(" | "));
  console.log("theme toggle (flip, relabel, blocked storage): checked");
}

// 4) data sources
(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const serve = csv => url => url.includes("raw.githubusercontent") ? Promise.resolve({ ok: true, text: () => Promise.resolve(csv) }) : Promise.resolve({ ok: true, json: () => Promise.resolve([{ commit: { committer: { date: "2026-12-28T06:30:00Z" } } }]) });
  const b = load(); await wait(50); if (!/Saved copy/.test(txt(b.d, "#status"))) fail("blocked");
  const l = load("", serve(liveNew)); await wait(150); if (!/Live/.test(txt(l.d, "#status")) || !/Dec 28, 2026/.test(txt(l.d, "#status")) || !/live on/.test(l.d.getElementById("live").className)) fail("live: " + txt(l.d, "#status"));
  if (txt(l.d, "#take") !== "Patient ratings track readmissions about twice as strongly as price does.") fail("live changed the answer");
  const st = load("", serve(liveStale)); await wait(150); if (!/Saved copy/.test(txt(st.d, "#status"))) fail("stale export must be rejected");
  const br = load("", serve("a,b\n1,2\n")); await wait(50); if (!/Saved copy/.test(txt(br.d, "#status"))) fail("malformed export must be rejected");
  console.log("sources: blocked, live, stale, malformed: checked");
  console.log(fails ? `\n${fails} FAILURE(S)` : "\nALL CHECKS PASSED");
})();
