// (25/12) PROVA DELLA LINEA DEL TURNO: Inizio e Fine servizio agli estremi, maschera a 4 posti (passata, corrente, 2 successive), "Tutto il turno" che segue allo stesso modo.
// La linea della metropolitana (26/12): fermate a inizio e fine di ogni attività, linea senza buchi da capolinea a capolinea, orari fuori dalla linea, disco sull'ora attuale.
// Turno inventato. Uso: node test/dati/maschera.mjs   (dalla radice del repo).
import { createRequire } from "node:module"; const require = createRequire(import.meta.url); let pw; try { pw = require("playwright"); } catch (e) { pw = require(process.env.NODE_PATH + "/playwright"); } const { chromium } = pw;
const dir = process.cwd(), b = await chromium.launch(); let err = 0, n = 0; const ok = (c, t, x) => { n++; if (!c) { err++; console.log("✗", t, JSON.stringify(x)); } };
const demo = () => { // turno inventato, sempre "a metà" rispetto all'ora di apertura
  const M = 60000, ora = Math.floor(Date.now()/M)*M - 40*M, z = n => new Date(ora + n*M), p2 = n => String(n).padStart(2,"0");
  const loc = d => d.getFullYear()+"-"+p2(d.getMonth()+1)+"-"+p2(d.getDate())+" "+p2(d.getHours())+":"+p2(d.getMinutes()), k = loc(new Date(ora)).slice(0,10);
  try { if (localStorage.getItem("demo.tretasti") === k) return; } catch(e) { return; }
  // [tipo, inizio prog, fine prog, da, a, treno, inizio eff, fine eff]  (minuti da adesso)
  const A = [["Briefing",-200,-190,"Alfa","Alfa","",-200,-191],["Guida auto",-190,-145,"Alfa","Beta Scalo","",-191,-148],["Udt On",-145,-125,"Beta Scalo","Beta Scalo","",-148,-122],["Prova freno",-125,-105,"Beta Scalo","Beta Scalo","",-122,-98],["Treno",-105,-40,"Beta Scalo","Gamma","90001",-98,-31],["Pausa",-40,-10,"Gamma","Gamma","",-31,-1],["Treno",-10,85,"Gamma","Delta Smistamento","90002",-1,null],["Manovra",85,105,"Delta Smistamento","Delta Smistamento",""],["Udt Off",105,115,"Delta Smistamento","Delta Smistamento",""],["Vettura",115,170,"Delta Smistamento","Alfa","99003"],["Debriefing",170,180,"Alfa","Alfa",""]];
  const seq = A.map((x,i)=>({u:"d"+i,tipo:x[0],treno:x[5],loco:"",da:x[3],a:x[4],p_ini:z(x[1]).toISOString(),p_fine:z(x[2]).toISOString(),dur:x[2]-x[1],inizio:x[6]!=null?z(x[6]).toISOString():null,fine:x[7]!=null?z(x[7]).toISOString():null,fermo:0,fermoDa:null,eventi:[],note:"",stato:x[7]!=null?"fatta":x[6]!=null?"corso":"prog"}));
  const set = (a,b) => localStorage.setItem(a, typeof b === "string" ? b : JSON.stringify(b));
  set("turno.benv","1"); set("turno.guida","0"); set("turno.schema","2");
  set("turno.v2."+k,{id:k,data:k,seq,chiuso:false,rif:{inizio:seq[0].p_ini,fine:seq[10].p_fine}});
  set("turno.prog."+k,{data:k,codice:"PROVA",mec:"MEC3",inizio:loc(z(-200)),fine:loc(z(180)),attivita:A.map(x=>({tipo:x[0],nome:x[0],inizio:loc(z(x[1])),fine:loc(z(x[2])),durata:x[2]-x[1],da:x[3],a:x[4],treno:x[5]}))});
  set("demo.tretasti",k);
};
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const tipi = {".html":"text/html", ".js":"text/javascript", ".json":"application/json", ".css":"text/css", ".woff2":"font/woff2"};
const srv = http.createServer((q, r) => { const f = path.join(dir, q.url === "/" ? "index.html" : q.url.split("?")[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, {"Content-Type":tipi[path.extname(f)] || "application/octet-stream"}); r.end(fs.readFileSync(f)); }).listen(0);
await Promise.all([[360, 760], [320, 640], [800, 360]].map(async ([w, h]) => {
  const p = await (await b.newContext({viewport:{width:w, height:h}, timezoneId:"Europe/Rome", locale:"it-IT"})).newPage(); let T = Date.parse("2026-12-10T09:00:00Z"); await p.clock.setFixedTime(new Date(T)); p.on("pageerror", e => ok(false, "errore pagina", e.message));
  await p.addInitScript(demo); await p.goto("http://localhost:" + srv.address().port + "/#turno"); await p.waitForSelector("#bInd:visible");
  const st = () => p.evaluate(() => { const o = document.getElementById("seq"), K = [...o.children], R = e => e.getBoundingClientRect(), c = K.findIndex(l => l.classList.contains("corso")), m = document.querySelector("#vT .modbar"), v = K.map((l, i) => l.offsetHeight ? i : -1).filter(i => i >= 0);
    return {n:K.length, c, v, taglio:v.length ? Math.max(0, Math.round(R(K[v.at(-1)]).bottom - R(o).bottom)) + o.scrollTop : 0, sotto:c > 0 ? Math.round(R(K[c - 1]).top - R(m).bottom) : null, tasti:Math.round(R(m).top), y:scrollY, larga:document.documentElement.scrollWidth > innerWidth, testi:[K[0], K[K.length - 1]].map(l => l.querySelector(".mtFN b").textContent).map(x => x.replace(/\s+/g, " ").toLowerCase()), pieni:[K[0], K[K.length - 1]].map(l => !!l.querySelector(".mtF.ok")), tut:document.getElementById("bTut").hidden}; });
  const quieto = async () => { await p.waitForTimeout(600); await p.waitForFunction(() => !document.getElementById("seq").style.height, null, {timeout:5000}); }, quattro = (s, t) => ok(s.v[0] === s.c - 1 && s.v.at(-1) === Math.min(s.c + 2, s.n - 1) && s.v.length === s.v.at(-1) - s.v[0] + 1 && s.taglio === 0 && !s.larga, "4 posti: " + t, s);
  const segue = (s, t) => ok(s.v.length === s.n && Math.abs(s.tasti) <= 1 && s.sotto >= 0 && s.sotto <= 8 && !s.larga, "turno intero segue: " + t, s);
  let s = await st(); quattro(s, "apertura"); ok(s.testi[0] === "inizio servizio", "scritta inizio", s.testi); ok(s.testi[1] === "" || s.testi[1] === "fine servizio", "scritta fine", s.testi); ok(s.pieni[0] && !s.pieni[1], "estremi a metà turno", s.pieni);
  await p.click("#bPa"); await quieto(); s = await st(); quattro(s, "pausa"); ok(s.c === 8, "pausa: scorsa di uno", s.c); await p.click("#bInd"); await quieto(); quattro(await st(), "indietro");
  await p.click("#bTut"); await quieto(); s = await st(); segue(s, "acceso"); ok(s.testi[1] === "fine servizio", "scritta fine", s.testi); await p.click("#bPa"); await quieto(); segue(await st(), "pausa"); await p.click("#bInd"); await quieto(); segue(await st(), "indietro");
  s = await p.evaluate(() => { const R = e => e.getBoundingClientRect(), o = document.getElementById("seq"), F = [...o.querySelectorAll(".mtFP")].map(e => R(e).top + R(e).height/2), T = [...o.querySelectorAll(".mtL:not(.su)")].map(e => [R(e).top, R(e).bottom]).sort((a, b) => a[0] - b[0]), q = o.querySelectorAll(".mtLQ"), i = 2*[...o.children].findIndex(l => l.classList.contains("corso")) - 1;
    return {vicine:F.every((y, k) => k < 3 || k % 2 === 0 || k > F.length - 3 || k === i + 2 || y - F[k-1] >= 1.7*(F[k-1] - F[k-2])), fermate:F.length, tratti:T.length, buchi:T.filter((t, k) => k && Math.abs(t[0] - T[k-1][1]) > 1).length, capi:Math.abs(T[0][0] - F[0]) < 1 && Math.abs(T.at(-1)[1] - F.at(-1)) < 1, dischi:q.length, disco:(R(q[0]).top + R(q[0]).height/2 - F[i])/(F[i+1] - F[i]), atteso:41/95 /* treno di 95 minuti partito da 41 */, fuori:[...o.querySelectorAll(".mtFT")].every(e => R(e).right <= R(e.parentNode.querySelector(".mtFP")).left + 1)}; });
  ok(s.fermate === 24 && s.tratti === 23 && s.vicine && !s.buchi && s.capi && s.dischi === 1 && Math.abs(s.disco - s.atteso) < .02 && s.fuori, "linea della metropolitana", s);
  await p.evaluate(() => { scrollTo(0, 200); renderTutto(); }); await quieto(); ok((await st()).y === 200, "scorso a mano: resta lì", (await st()).y);
  await p.evaluate(() => { location.hash = "mese"; }); await p.waitForTimeout(200); await p.evaluate(() => { location.hash = "turno"; }); await quieto(); segue(await st(), "rientro nella scheda");
  await p.click("#bTut"); await quieto(); quattro(await st(), "di nuovo 4"); await p.click("#bMod"); await p.waitForTimeout(200); ok(await p.evaluate(() => document.getElementById("bTut").hidden && !document.querySelector("#seq.masch,.modbar.segue")), "modifica turno senza maschera"); await p.click("#bMod"); await quieto(); quattro(await st(), "dopo Salva");
  for (let i = 0; i < 12 && (await st()).c > 0; i++) { quattro(await st(), "avanti " + i); T += 3e5; await p.clock.setFixedTime(new Date(T)); await p.click("#bAv"); await quieto(); }
  s = await st(); ok(s.c < 0 && s.v.length === s.n && s.tut && s.pieni[0] && s.pieni[1], "finito: turno intero, Fine servizio verde", s);
  await p.click("#bRia"); await quieto(); quattro(await st(), "Riapri");
  for (let i = 0; i < 14 && await p.isVisible("#bInd"); i++) { await p.click("#bInd"); await quieto(); s = await st(); if (s.c > 0) quattro(s, "indietro " + i); }
  ok(s.c < 0 && s.v.length === 0 && s.tut, "da iniziare: solo il riepilogo", s); await p.click("#bAv"); await quieto(); quattro(await st(), "ripartito");
  await p.context().close(); }));
await b.close(); srv.close(); console.log(n + " prove, " + err + " errori"); process.exit(err ? 1 : 0);
