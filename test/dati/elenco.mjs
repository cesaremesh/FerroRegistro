// (25/12) PROVA: Mappa turno senza isole; impresa scelta nei Dati base; tasto Sonno che diventa FerroMercato; REC nel Mese e un solo turno in corso.
// Uso: node test/dati/elenco.mjs   (dalla radice del repo). FOTO=<cartella> per le schermate.
import { createRequire } from "node:module"; const require = createRequire(import.meta.url); let pw; try { pw = require("playwright"); } catch (e) { pw = require(process.env.NODE_PATH + "/playwright"); } const { chromium } = pw;
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const dir = process.cwd(), b = await chromium.launch(); let err = 0, n = 0; const ok = (c, t, x) => { n++; if (!c) { err++; console.log("✗", t, JSON.stringify(x)); } };
const tipi = {".html":"text/html", ".js":"text/javascript", ".json":"application/json", ".css":"text/css", ".woff2":"font/woff2"};
const srv = http.createServer((q, r) => { const f = path.join(dir, q.url === "/" ? "index.html" : q.url.split("?")[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, {"Content-Type":tipi[path.extname(f)] || "application/octet-stream"}); r.end(fs.readFileSync(f)); }).listen(0);
const O = (g, h) => new Date(g + "T" + h + ":00+01:00").toISOString();
const turno = (g, stati, id = g) => { const A = [["Briefing","05:00","05:10"],["Treno","05:10","09:50"],["Debriefing","09:50","10:00"]].map((x, i) => ({u:id + i, tipo:x[0], treno:i === 1 ? "90001" : "", loco:"", da:"Bologna Centrale", a:i === 1 ? "Prato Centrale" : "Bologna Centrale", p_ini:O(g, x[1]), p_fine:O(g, x[2]), dur:(new Date(O(g, x[2])) - new Date(O(g, x[1])))/60000,
  inizio:stati[i] === "prog" ? null : O(g, x[1]), fine:stati[i] === "fatta" ? O(g, x[2]) : null, fermo:0, fermoDa:null, eventi:[], note:"", stato:stati[i]})); return {id, data:id, seq:A, chiuso:stati.every(s => s === "fatta"), rif:{inizio:A[0].p_ini, fine:A[2].p_fine}}; };
const IERI = "2026-12-09", OGGI = "2026-12-10", DOM = "2026-12-11", FATTI = ["fatta","fatta","fatta"], CORSO = ["fatta","corso","prog"], PROG = ["prog","prog","prog"];
const telefono = async (turni, altro = {}, w = 390, h = 800) => { const c = await b.newContext({viewport:{width:w, height:h}, timezoneId:"Europe/Rome", locale:"it-IT", hasTouch:true}), p = await c.newPage(); await p.clock.setFixedTime(new Date(OGGI + "T06:00:00Z")); p.on("pageerror", e => ok(false, "errore pagina", e.message));
  const d = {"turno.schema":"2", "turno.benv":"1", "turno.guida":"0", ...altro}; for (const t of turni) d["turno.v2." + t.id] = JSON.stringify(t);
  await p.addInitScript(d => { if (localStorage.getItem("turno.benv")) return; for (const k in d) localStorage.setItem(k, d[k]); }, d); await p.goto("http://localhost:" + srv.address().port + "/#turno"); await p.waitForSelector("#dock:visible"); await p.waitForTimeout(300); return p; };
const vai = async (p, v) => { await p.evaluate(v => { location.hash = v; }, v); await p.waitForTimeout(350); }, foto = async (p, x) => { if (process.env.FOTO) await p.screenshot({path:path.join(process.env.FOTO, x + ".png")}); };
const leggi = (p, g) => p.evaluate(g => JSON.parse(localStorage.getItem("turno.v2." + g)), g), apri = async (p, g) => { await p.evaluate(g => vaiTurno(g), g); await p.waitForTimeout(300); };
const mese = async p => { await vai(p, "mese"); return p.evaluate(() => [...document.querySelectorAll("#mGr .mG[data-k]")].filter(x => x.querySelector(".rec")).map(x => ({k:x.dataset.k, tx:[...x.querySelectorAll(".rec,.o,.hf")].map(y => y.textContent).join("|"), et:x.getAttribute("aria-label"), esce:[...x.querySelectorAll(".rec")].some(r => r.getBoundingClientRect().right > x.getBoundingClientRect().right || r.scrollWidth > r.clientWidth)}))); };
const premi = async (p, s) => { const r = await p.locator(s).boundingBox(); await p.mouse.move(r.x + r.width/2, r.y + r.height/2); await p.mouse.down(); await p.waitForTimeout(700); await p.mouse.up(); await p.waitForTimeout(200); };

await Promise.all([[390, 800], [320, 640], [800, 360]].map(async ([w, h]) => { const nm = w + "x" + h; { // mappa turno senza isole, REC nel Mese
  const p = await telefono([turno(IERI, FATTI), turno(OGGI, CORSO), turno(DOM, PROG)], {}, w, h);
  await p.waitForSelector("#mpMini:visible"); await p.click("#mpMini"); await p.waitForFunction(() => document.getElementById("h1").textContent === "Mappa turno"); await p.waitForTimeout(800);
  ok(await p.evaluate(() => !document.getElementById("dock").offsetHeight && !document.getElementById("dockV").offsetHeight && !document.body.classList.contains("conDock")), nm + " isole sulla Mappa turno"); await foto(p, "mappa_" + nm);
  await vai(p, "turno"); ok(await p.isVisible("#bAv"), nm + " nel Turno le isole restano");
  const R = await mese(p); ok(R.length === 1 && R[0].k === OGGI && R[0].tx === "REC" && /in corso/.test(R[0].et) && !R[0].esce, nm + " REC", R); await foto(p, "mese_" + nm);
  await p.context().close(); } }));

{ // un solo turno in corso
  const p = await telefono([turno(IERI, CORSO), turno(OGGI, PROG), turno(DOM, FATTI)]); const fermo = async t => { const s = await leggi(p, OGGI); ok(s.seq.every(a => a.stato === "prog"), t + ": è partito", s.seq); ok(/9 dicembre/i.test(await p.textContent("#avv1")) && await p.isVisible("#avv1 button"), t + ": avviso", await p.textContent("#avv1")); };
  await p.click("#bAv"); await fermo("Inizia"); await foto(p, "bloccato"); await p.evaluate(() => fuoriProgramma("Attesa")); await fermo("Fuori programma"); await vai(p, "attivita"); await p.click("#bGo"); { const s = await leggi(p, OGGI); ok(s.seq.every(a => a.stato === "prog") && /9 dicembre/i.test(await p.textContent("#msg")), "Inizia dall'attività", await p.textContent("#msg")); }
  await apri(p, DOM); await p.click("#bRia"); await p.waitForTimeout(200); ok((await leggi(p, DOM)).seq.every(a => a.stato === "fatta"), "Riapri con un altro in corso");
  let R = await mese(p); ok(R.length === 1 && R[0].k === IERI, "REC sul turno di ieri", R);
  await apri(p, OGGI); await p.click("#bAv"); await p.click("#avv1 button"); await p.waitForTimeout(300); ok(await p.inputValue("#dd") === IERI, "Apri quel turno");
  await p.click("#bAv"); await p.waitForTimeout(200); await p.click("#bAv"); await p.waitForTimeout(200); await p.click("#bAv"); await p.waitForTimeout(300); const f = await leggi(p, IERI); ok(f.chiuso, "chiuso quello di ieri", f.seq);
  await apri(p, OGGI); ok(!(await p.isVisible("#undo")), "Annulla di un altro turno ancora in vista"); await p.click("#bAv"); await p.waitForTimeout(300); ok((await leggi(p, OGGI)).seq[0].stato === "corso", "ora parte"); R = await mese(p); ok(R.length === 1 && R[0].k === OGGI, "REC passato a oggi", R); await p.context().close(); }
{ // due turni nello stesso giorno, dati vecchi con due turni in corso
  const p = await telefono([turno(IERI, CORSO), turno(OGGI, FATTI), (() => { const t = turno(OGGI, CORSO, OGGI + "~2"); t.seq.forEach(a => { for (const k of ["p_ini", "p_fine", "inizio", "fine"]) if (a[k]) a[k] = new Date(+new Date(a[k]) + 12*36e5).toISOString(); }); t.rif = {inizio:t.seq[0].p_ini, fine:t.seq[2].p_fine}; return t; })()]);
  const R = await mese(p); ok(R.length === 1 && R[0].k === OGGI && /05:0010:00\|REC/.test(R[0].tx), "due turni: REC solo sul secondo", R); await foto(p, "mese_doppio"); await p.context().close(); }

{ // tasto Sonno / FerroMercato
  const p = await telefono([turno(OGGI, PROG)]), st = () => p.evaluate(() => { const t = document.getElementById("tS"), V = q => t.querySelector(q).getBoundingClientRect().width > 0; return [location.hash, t.getAttribute("aria-label"), V(".tLun"), V(".icCar"), t.classList.contains("on"), document.getElementById("tM").classList.contains("on")].join(" "); });
  ok(await st() === "#turno Sonno true false false false", "di base Sonno", await st()); await premi(p, "#tS"); ok(await st() === "#turno FerroMercato false true false false", "pressione lunga: cambia solo il tasto", await st()); await foto(p, "carrello");
  await p.click("#tS"); await p.waitForTimeout(300); ok(await st() === "#mercato FerroMercato false true true false", "tocco: FerroMercato", await st()); await p.reload(); await p.waitForTimeout(500); ok(await st() === "#mercato FerroMercato false true true false", "resta dopo la riapertura", await st());
  await premi(p, "#tS"); ok(await st() === "#mercato Sonno true false false true", "di nuovo Sonno, la pagina non cambia", await st()); await p.click("#tS"); await p.waitForTimeout(300); ok(await st() === "#sonno Sonno true false true false", "tocco: Sonno", await st()); await p.context().close(); }

{ // Dati base: impresa scelta
  const base = {versione:1, id:"b1", nome:"Nome Vecchio", v:2, data:"2026-12-01T08:00:00Z", el:{poi:[], linee:[], manovre:[], camminamenti:[], spostamenti:[], binari:[], sigle:{}}, prec:null, spente:[], cura:{fuori:[], proposte:[]}};
  const p = await telefono([turno(OGGI, PROG)], {"turno.base":JSON.stringify(base)}), pag = async () => { await p.evaluate(() => apriSet("base")); await p.waitForSelector("#dSetC .baP"); await p.waitForTimeout(200); const t = await p.textContent("#dSetC"); await foto(p, "base"); await p.click("#bSetX"); return t; };
  ok(/Base di Nome Vecchio/.test(await pag()), "senza impresa scelta resta il nome della base"); await p.context().close();
  const q = await telefono([turno(OGGI, PROG)]); await q.evaluate(() => apriSet("base")); await q.waitForSelector("#baNome"); await q.fill("#baNome", "Impresa Nuova"); await q.locator("#dSetC button", {hasText:"Inizia a curarla"}).click(); await q.waitForTimeout(300); ok(/Base di Impresa Nuova/.test(await q.textContent("#dSetC")) && await q.evaluate(() => JSON.parse(localStorage.getItem("turno.impostazioni")).impresa) === "Impresa Nuova", "nome scritto creando la base = impresa scelta"); await q.click("#bSetX");
  await q.evaluate(() => { const i = JSON.parse(localStorage.getItem("turno.impostazioni")); i.impresa = "Impresa Scelta"; localStorage.setItem("turno.impostazioni", JSON.stringify(i)); }); await q.reload(); await q.waitForTimeout(500);
  await q.evaluate(() => apriSet("base")); await q.waitForSelector("#dSetC .baP"); const t = await q.textContent("#dSetC"); ok(/Base di Impresa Scelta/.test(t) && !/Impresa Nuova/.test(t), "impresa cambiata nelle impostazioni", t.slice(0, 200)); await foto(q, "base");
  ok(await q.evaluate(() => baFile(baLeggi()).nome) === "Impresa Scelta", "nome nel file per i colleghi"); await q.context().close(); }
await b.close(); srv.close(); console.log(n + " prove, " + err + " errori"); process.exit(err ? 1 : 0);
