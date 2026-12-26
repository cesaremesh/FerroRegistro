// ===== (19/12, Cesare) FERROMERCATO: scambio dei turni tra colleghi, senza server. =====
// Il ponte è WhatsApp (o qualsiasi condivisione): ogni passaggio è un link con dentro solo i turni di quei giorni, compressi.
// 1) chi richiede pubblica una RICHIESTA: giorni, il suo turno, la fascia oraria che vuole liberare (impostabile), immagine del turno;
// 2) un collega apre il link: la sua app confronta il suo turno di quei giorni con la fascia e col CCNL (per lui) e può "Offrire il suo turno" (link-offerta);
// 3) chi richiede apre i link-offerta: si raccolgono nella richiesta, con il COMPARATORE (scala 00-24, fascia, CCNL con i giorni prima e dopo, fine max, differenza indennità);
// 4) sceglie solo chi richiede ("Scelgo questo" = link di conferma per quel collega); 5) in attesa della Sala Operativa, poi "Applica" su entrambi i telefoni:
// turni scambiati, il turno di prima resta conservato nel giorno (scambio.orig) e si rimette con "Rimetti il turno originale". Annullabile prima di Applica.
// Nei link: solo i turni, il nome solo se scritto qui. Archivio sul telefono: turno.mercato.
const MK_KEY = "turno.mercato", MK_URL = "https://cesaremesh.github.io/FerroRegistro/m/";
let MK = (()=>{ try { const v = JSON.parse(localStorage.getItem(MK_KEY)||"null"); if (v && Array.isArray(v.rich) && Array.isArray(v.off)) return v; } catch(e) {} return {nome:"", rich:[], off:[], nuove:0}; })();
const mkSalva = () => { let fine = null; dbSicuro(()=>{ const v = fdLeggi(MK_KEY) || {}, r = dbElenco("mercato", [...MK.rich, ...MK.off], [...(Array.isArray(v.rich) ? v.rich : []), ...(Array.isArray(v.off) ? v.off : [])]); fine = () => dbEliminati(r.tolti, r.qui); }); try { localStorage.setItem(MK_KEY, JSON.stringify(MK)); if (fine) dbSicuro(fine); } catch(e) {} };
let mkFocus = null, mkInfo = "";
const mkId = () => (Math.random().toString(36).slice(2, 8) + Math.random().toString(36).slice(2, 8)).padEnd(12, "0"); // (25/12) 12 caratteri: due telefoni non fanno mai lo stesso codice
const mkNome = () => String(MK.nome||"").trim().slice(0, 30);
const mkChi = n => n ? n : "un collega", mkChiM = n => { const t = mkChi(n); return t.charAt(0).toUpperCase() + t.slice(1); };
// --- codifica dei link: JSON compresso (deflate) in base64 per URL. Senza CompressionStream resta JSON in chiaro ("j")
const b64u = u8 => { let s = ""; for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const u8Di = s => { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
async function mkCodifica(o){ const j = new TextEncoder().encode(JSON.stringify(o));
  if (window.CompressionStream) { try { const z = new Uint8Array(await new Response(new Blob([j]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer()); return "z" + b64u(z); } catch(e) {} }
  return "j" + b64u(j); }
async function mkDecodifica(s){ s = String(s||"").trim(); if (!/^[zj][A-Za-z0-9_-]+$/.test(s)) return null;
  try { let u = u8Di(s.slice(1)); if (s[0] === "z") u = new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
    const o = JSON.parse(new TextDecoder().decode(u)); return o && o.v === 1 && typeof o.t === "string" ? o : null; } catch(e) { return null; } }
const mkLink = p => MK_URL + "#" + p;
function mkPayloadDi(testo){ // da un link (o da un testo che lo contiene) al codice
  const t = String(testo||""); let m = t.match(/[#?&](?:p=|mk=)?([zj][A-Za-z0-9_-]{8,})/); if (!m) m = t.match(/\/m\/?#([zj][A-Za-z0-9_-]{8,})/); if (!m) m = t.trim().match(/^([zj][A-Za-z0-9_-]{8,})$/); return m ? m[1] : null; }
// --- turno compatto di un giorno: {d, i, f (minuti dalla mezzanotte del giorno), c codice, m modulo, a:[[tipo, inizio, durata, treno, da, a]]}; {d, ass} = ferie/mutua; null = riposo
const minDi = (k, t) => giorniTra(dataDi(k), kDi(t))*1440 + t.getHours()*60 + t.getMinutes();
const oraDi = (k, m) => { const g = d0Di(k); return new Date(g.getFullYear(), g.getMonth(), g.getDate(), 0, Math.round(m)); };
const hmM = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return pad(Math.floor(m/60)) + ":" + pad(m%60); };
function mkTurno(k){
  k = dataDi(k); const info = giornoInfo(k); if (!info) return null; if (info.assenza) return {d:k, ass:info.assenza === "ferieap" ? "ferie" : info.assenza};
  const {s, p} = giornoDati(k), seq = s && s.seq && s.seq.length ? s.seq : (p && p.attivita || []).map(daProg);
  const a = seq.map(x=>{ const i = D(x.p_ini) || D(x.inizio); return i ? [tipoN(x.tipo), minDi(k, i), Math.max(0, Math.round(+x.dur || 0)), x.treno||"", x.da||"", x.a||""] : null; }).filter(Boolean);
  const C = {d:k, i: info.ini ? minDi(k, info.ini) : a.length ? a[0][1] : null, f: info.fin ? minDi(k, info.fin) : a.length ? Math.max(...a.map(x=>x[1] + x[2])) : null, a};
  if (C.i == null || C.f == null || C.f <= C.i) return null;
  if (info.codice) C.c = info.codice; const mec = (s && s.mec) || (p && p.mec); if (mec) C.m = mec; return C; }
function mkProg(C){ // turno compatto -> programmato come lo scrive Importa (turno.prog.<data>)
  const t = m => { const x = oraDi(C.d, m); return kDi(x) + " " + hm(x); };
  const P = {data:C.d, inizio:t(C.i), fine:t(C.f), codice:C.c||"", attivita:(C.a||[]).map(([tipo, i, dur, treno, da, a])=>({tipo, nome:tipo, treno, da, a, inizio:t(i), fine:t(i + dur), durata:dur}))};
  if (C.m) P.mec = C.m; P.fascia = notturno({ini:D(P.inizio), fin:D(P.fine)}) ? "notturno" : "diurno"; return P; }
const mkT = C => { const P = mkProg(C); return {id:C.d, data:C.d, seq:P.attivita.map(daProg), rif:{inizio:P.inizio, fine:P.fine}, chiuso:false, virt:true}; };
const mkBlocco = C => ({k:C.d, ini:oraDi(C.d, C.i), fin:oraDi(C.d, C.f), pIni:oraDi(C.d, C.i), pFin:oraDi(C.d, C.f), conc:false, codice:C.c||""});
const mkGiorni = (d, g) => Array.from({length:Math.max(1, g||1)}, (_, i)=>kPiu(d, i));
const mkEt = C => !C ? "riposo" : C.ass ? nomeAss(C.ass).toLowerCase() : hmM(C.i) + "-" + hmM(C.f) + (C.c ? " · " + C.c : "");
// --- verifiche
function mkFascia(fl, d, tu){ // tu = turni che resterebbero a chi libera la fascia: nessuno deve toccarla
  const out = []; (tu||[]).forEach((C, i)=>{ if (!C) return; if (C.ass) { out.push(giornoIt(kPiu(d, i)) + ": " + nomeAss(C.ass).toLowerCase()); return; }
    const sh = giorniTra(d, C.d)*1440, a = C.i + sh, b = C.f + sh; if (a < fl[1] && b > fl[0]) out.push(giornoIt(C.d) + ": turno " + hmM(C.i) + "-" + hmM(C.f) + " dentro la fascia"); });
  return out; }
function mkLimiti(C){ return conGiorno(C && C.d, ()=>mkLimitiG(C)); }
function mkLimitiG(C){ // limiti del singolo turno con i moduli di QUESTO telefono
  if (!C || C.ass) return {r:[], fm:null}; const b = mkBlocco(C), nt = notturno(b), E = equip(C.m), L = E[nt ? "notturno" : "diurno"], Z = sezDi(), r = [];
  const lav = C.f - C.i, cond = (C.a||[]).filter(x=>{ const g = gruppo(x[0]); return g === "treno" || g === "loco"; }).reduce((s, x)=>s + x[2], 0);
  if (lav > L.lavoro) r.push(["Lavoro " + mins(lav) + ", massimo " + mins(L.lavoro), citaCCNL("lav") + " " + E.nome + (nt ? " notturno" : " diurno")]);
  if (L.condotta && cond > L.condotta) r.push(["Condotta " + mins(cond) + ", massimo " + mins(L.condotta), citaCCNL("cond") + " " + E.nome]);
  return {r, fm: new Date(Math.min(b.ini.getTime() + L.fine*M, b.fin.getTime() + Z.dopo*M))}; }
function mkCcnl(ds, nuovi){ // regole tra più giorni se nei giorni ds avessi i turni nuovi: solo le violazioni che oggi non ci sono
  const k0 = kPiu(ds[0], -21), k1 = kPiu(ds[ds.length-1], 21), BL = blocchiCtl(k0, k1), dentro = b => ds.includes(dataDi(b.k));
  const NB = BL.filter(b=>!dentro(b)); nuovi.forEach((C, i)=>{ if (!C) return; if (C.ass) { const a = d0Di(ds[i]), z = new Date(a); z.setDate(z.getDate()+1); NB.push({k:ds[i], ini:a, fin:z, pIni:a, pFin:z, ass:C.ass}); } else NB.push(mkBlocco(C)); });
  NB.sort((a, b)=>a.ini - b.ini);
  let prima = []; try { prima = controlli(BL); } catch(e) {} const vis = new Set(prima.map(v=>v.k + "|" + v.t));
  const lo = kPiu(ds[0], -3), hi = kPiu(ds[ds.length-1], 3);
  let dopo = []; try { dopo = controlli(NB); } catch(e) {}
  return dopo.filter(v=>!vis.has(v.k + "|" + v.t) && v.g >= lo && v.g <= hi); }
const mkInd = tu => (tu||[]).reduce((s, C)=>{ if (!C || C.ass) return s; const r = calcInd(mkT(C), false); return s + (r ? r.tot : 0); }, 0);
// esame completo di uno scambio per QUESTO telefono: avrei "nuovi" al posto di "miei" nei giorni ds
function mkEsame(ds, miei, nuovi, fl, chiLibera){ // chiLibera = i turni che devono stare fuori dalla fascia (quelli che resterebbero a chi chiede)
  const fa = fl ? mkFascia(fl, ds[0], chiLibera) : [], cc = mkCcnl(ds, nuovi), li = nuovi.map(mkLimiti), lim = li.flatMap(x=>x.r);
  const ass = nuovi.some(C=>C && C.ass) || miei.some(C=>C && C.ass);
  const de = mkInd(nuovi) - mkInd(miei); return {fa, cc, lim, fm: li.map(x=>x.fm), ass, de, ok: !fa.length && !ass, pulito: !fa.length && !ass && !cc.length && !lim.length}; }
// --- disegno: una riga 00-24 per giorno
function mkBarra(C, k, fl, d0){ // C = turno compatto (anche di un altro giorno: si disegna solo la parte dentro il giorno k)
  const b = document.createElement("div"); b.className = "fmB"; [6, 12, 18].forEach(h=>{ const t = document.createElement("span"); t.className = "fmT"; t.style.left = (h/24*100) + "%"; b.append(t); });
  const sh = C && !C.ass ? giorniTra(k, C.d)*1440 : 0, put = (a, z, el) => { a = Math.max(0, a); z = Math.min(1440, z); if (z <= a) return false; el.style.left = (a/1440*100) + "%"; el.style.width = ((z - a)/1440*100) + "%"; b.append(el); return true; };
  if (fl) { const s0 = giorniTra(k, d0)*1440, f = document.createElement("span"); f.className = "fmFa"; put(fl[0] + s0, fl[1] + s0, f); }
  let n = 0; if (C && !C.ass) (C.a && C.a.length ? C.a : [["Altro", C.i, C.f - C.i]]).forEach(([tipo, i, dur])=>{ const s = document.createElement("i"); s.style.background = "var(" + GR[gruppo(tipo)][1] + ")"; if (put(i + sh, i + sh + Math.max(dur, 4), s)) n++; });
  if (!n) { const v = document.createElement("span"); v.className = "fmV"; v.textContent = C && C.ass ? nomeAss(C.ass) : "riposo"; b.append(v); }
  return b; }
function mkRighe(el, ds, nome, tu, fl, sotto){ // una riga per giorno; i turni che passano la mezzanotte continuano nella riga dopo
  ds.forEach((k, i)=>{ const r = document.createElement("div"); r.className = "fmR"; const n = document.createElement("div"); n.className = "fmN"; n.textContent = i ? "" : nome;
    if (ds.length > 1 || sotto) { const sm = document.createElement("small"); sm.textContent = (ds.length > 1 ? giornoIt(k).split(" ").slice(0, 2).join(" ") : "") + (sotto && !i ? (ds.length > 1 ? " · " : "") + sotto : ""); n.append(sm); }
    const wrap = document.createElement("div"); const C = tu[i], P = i ? tu[i-1] : null;
    // la riga del giorno k mostra il suo turno e la coda del turno del giorno prima
    const bar = mkBarra(C, k, fl, ds[0]); if (P && !P.ass && P.f > 1440) { const sh = -1440; (P.a||[]).forEach(([tipo, a0, dur])=>{ const a = a0 + sh, z = a + dur; if (z <= 0) return; const s = document.createElement("i"); s.style.background = "var(" + GR[gruppo(tipo)][1] + ")"; s.style.left = (Math.max(0, a)/1440*100) + "%"; s.style.width = ((Math.min(1440, z) - Math.max(0, a))/1440*100) + "%"; bar.append(s); }); const v = bar.querySelector(".fmV"); if (v) v.remove(); }
    wrap.append(bar); r.append(n, wrap); el.append(r); }); }
function mkScala(el){ const s = document.createElement("div"); s.className = "fmSc"; ["00", "06", "12", "18", "24"].forEach(t=>{ const x = document.createElement("span"); x.textContent = t; s.append(x); }); el.append(s); }
function mkEsito(el, E, chi){ // righe colorate: fascia, CCNL, limiti, fine max, indennità
  const box = document.createElement("div"); box.className = "fmEs"; const riga = (cl, t, sm) => { const d = document.createElement("div"); d.className = cl; d.textContent = t; if (sm) { const s = document.createElement("small"); s.textContent = sm; d.append(s); } box.append(d); };
  if (E.ass) riga("err", "In quei giorni c'è un'assenza (ferie, mutua, permesso): non si può scambiare.");
  if (E.fa.length) E.fa.forEach(t=>riga("err", "La fascia non resta libera", t)); else if (!E.ass) riga("ok", "La fascia resta libera");
  E.lim.forEach(([t, c])=>riga("warn", t, c));
  if (E.cc.length) E.cc.forEach(v=>riga("warn", (chi ? chi + ": " : "") + v.t, v.cit)); else if (!E.ass) riga("ok", "Riposi, notti e RFR in regola con i giorni prima e dopo" + (chi ? " (" + chi.toLowerCase() + ")" : ""));
  const fm = E.fm.filter(Boolean); if (fm.length) riga("", "Fine servizio massima " + fm.map(hm).join(", ") + " (col modulo del turno)");
  const de = Math.round(E.de*100)/100; riga(de > 0 ? "ok" : de < 0 ? "warn" : "", "Indennità: " + (de > 0 ? "guadagni " : de < 0 ? "perdi " : "uguali, ") + (de ? eur(Math.abs(de)) : "nessuna differenza"), "Stima con gli importi delle tue impostazioni");
  el.append(box); }
// --- condivisione: testo + immagine (WhatsApp, ecc.). Senza condivisione il testo si copia
async function mkCondividi(testo, png, nome){
  const files = png ? [new File([png], nome || "ferromercato.png", {type:"image/png"})] : null;
  if (simBlocca()) return false;
  if (navigator.share) { try { if (files && navigator.canShare && navigator.canShare({files, text:testo})) await navigator.share({files, text:testo}); else await navigator.share({text:testo}); return true; } catch(e) { if (e && e.name === "AbortError") return false; } }
  try { await navigator.clipboard.writeText(testo); mkInfo = "Testo e link copiati: incollali nel gruppo WhatsApp."; } catch(e) { mkInfo = "Copia questo testo e incollalo nel gruppo:\n" + testo; }
  renderTutto(); return true; }
// immagine pulita del turno, per il gruppo
async function mkImmagine(R){
  try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch(e) {}
  const ds = mkGiorni(R.d, R.g), W = 1080, H = 250 + ds.length*120, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d"), cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim() || "#888";
  const tit = cs.getPropertyValue("--f-tit").trim() || "sans-serif", txt = cs.getPropertyValue("--f-txt").trim() || "sans-serif";
  x.fillStyle = v("--bg"); x.fillRect(0, 0, W, H);
  x.fillStyle = v("--acc"); x.font = "700 56px " + tit; x.fillText("FERROMERCATO", 48, 84);
  x.fillStyle = v("--ink"); x.font = "600 40px " + tit; x.fillText("Cerco cambio · " + giornoIt(R.d) + (ds.length > 1 ? " (" + ds.length + " giorni)" : ""), 48, 140);
  x.fillStyle = v("--mut"); x.font = "400 30px " + txt; x.fillText("Libero dalle " + hmM(R.fl[0]) + " alle " + hmM(R.fl[1]) + (R.fl[1] > 1440 ? " del " + oraDi(R.d, R.fl[1]).getDate() : ""), 48, 186);
  const L = 48, Wb = W - 96; ds.forEach((k, j)=>{ const y = 230 + j*120;
    x.fillStyle = v("--mut"); x.font = "400 26px " + txt; x.fillText(giornoIt(k) + ": " + mkEt(R.tu[j]), L, y);
    x.fillStyle = v("--s1"); x.fillRect(L, y + 14, Wb, 48); x.strokeStyle = v("--line"); x.lineWidth = 2; x.strokeRect(L, y + 14, Wb, 48);
    const s0 = giorniTra(k, R.d)*1440, fa = Math.max(0, R.fl[0] + s0), fz = Math.min(1440, R.fl[1] + s0);
    const segs = []; [[R.tu[j], 0], [R.tu[j-1], -1440]].forEach(([C, sh])=>{ if (C && !C.ass) (C.a||[]).forEach(([tipo, i, dur])=>segs.push([tipo, i + sh, i + sh + Math.max(dur, 4)])); });
    segs.forEach(([tipo, a, z])=>{ a = Math.max(0, a); z = Math.min(1440, z); if (z <= a) return; x.fillStyle = v(GR[gruppo(tipo)][1]); x.fillRect(L + a/1440*Wb, y + 20, (z - a)/1440*Wb, 36); });
    if (fz > fa) { x.setLineDash([10, 8]); x.strokeStyle = v("--acc"); x.lineWidth = 4; x.strokeRect(L + fa/1440*Wb, y + 12, (fz - fa)/1440*Wb, 52); x.setLineDash([]); }
    x.fillStyle = v("--mut"); x.font = "400 22px " + txt; ["00", "06", "12", "18", "24"].forEach((t, i)=>{ x.textAlign = i === 0 ? "left" : i === 4 ? "right" : "center"; x.fillText(t, L + i/4*Wb, y + 92); }); x.textAlign = "left"; });
  x.fillStyle = v("--mut"); x.font = "400 24px " + txt; x.fillText("Apri il link con FerroRegistro per confrontarlo col tuo turno", 48, H - 24);
  return await new Promise(ok=>c.toBlob(ok, "image/png")); }
// --- messaggi: R richiesta, O offerta, S scelta (conferma al collega scelto), C chiusa (per gli altri), A annullato
async function mkInvia(tipo, rec, extra){
  const n = mkNome(); let o, testo, png = null;
  if (tipo === "R") { o = {v:1, t:"R", id:rec.id, d:rec.d, g:rec.g, fl:rec.fl, tu:rec.tu}; if (n) o.n = n;
    testo = "FerroMercato: cerco un cambio turno per " + giornoIt(rec.d) + (rec.g > 1 ? " e i " + (rec.g - 1) + " giorni dopo" : "") + ".\nIl mio turno: " + rec.tu.map(mkEt).join(" / ") + ".\nVorrei essere libero dalle " + hmM(rec.fl[0]) + " alle " + hmM(rec.fl[1]) + ".\nApri il link con FerroRegistro per vedere se il tuo turno va bene e offrirlo:\n";
    try { png = await mkImmagine(rec); } catch(e) {} }
  else if (tipo === "O") { o = {v:1, t:"O", r:rec.id, o:rec.o, d:rec.d, g:rec.g, tu:rec.mio}; if (n) o.n = n;
    testo = "FerroMercato: ti offro il mio turno per " + giornoIt(rec.d) + ": " + rec.mio.map(mkEt).join(" / ") + ". Apri il link con FerroRegistro per confrontarlo:\n"; }
  else if (tipo === "S") { const of = extra; o = {v:1, t:"S", r:rec.id, o:of.o, d:rec.d, g:rec.g, mio:rec.tu, tuo:of.tu}; if (n) o.n = n;
    testo = "FerroMercato: ho scelto il tuo turno per " + giornoIt(rec.d) + ". Ora va chiesto alla Sala Operativa; quando approva, apri il link e tocca Applica:\n"; }
  else if (tipo === "C") { o = {v:1, t:"C", r:rec.id, d:rec.d}; if (n) o.n = n; testo = "FerroMercato: il cambio turno di " + giornoIt(rec.d) + " è chiuso, ho scelto un'altra offerta. Grazie a tutti.\n"; }
  else { o = {v:1, t:"A", r:rec.id, o: rec.o || (extra && extra.o) || "", d:rec.d}; if (n) o.n = n; testo = "FerroMercato: lo scambio di " + giornoIt(rec.d) + " è annullato.\n"; }
  const p = await mkCodifica(o); return mkCondividi(testo + mkLink(p), png, "ferromercato_" + rec.d + ".png"); }
// --- arrivo di un link (dall'app, dalla versione web o incollato)
async function mkRicevi(testo){
  const p = mkPayloadDi(testo), o = p ? await mkDecodifica(p) : null;
  if (!o) { mkInfo = "Link FerroMercato non valido o incompleto."; return false; }
  const ok = v => typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v), turni = a => Array.isArray(a) ? a.map(C=>C && typeof C === "object" && ok(C.d) ? C : null) : [];
  if (!ok(o.d)) { mkInfo = "Link FerroMercato non valido."; return false; }
  const g = Math.min(3, Math.max(1, +o.g || 1)); let r;
  if (o.t === "R") { if (MK.rich.some(x=>x.id === o.id)) { mkFocus = o.id; mkInfo = "È una tua richiesta."; return true; }
    r = MK.off.find(x=>x.id === o.id); const mio = mkGiorni(o.d, g).map(mkTurno);
    if (!r) { r = {id:o.id, d:o.d, g, fl:Array.isArray(o.fl) ? o.fl.map(Number) : [0, 1440], n:String(o.n||"").slice(0,30), tu:turni(o.tu), mio, o:mkId(), stato:"vista", il:new Date().toISOString()}; MK.off.unshift(r); }
    else if (r.stato === "vista") r.mio = mio;
    mkFocus = r.id; }
  else if (o.t === "O") { r = MK.rich.find(x=>x.id === o.r); if (!r) { mkInfo = "Questa offerta risponde a una richiesta che non è su questo telefono."; return false; }
    const of = {o:String(o.o||mkId()), n:String(o.n||"").slice(0,30), tu:turni(o.tu), il:new Date().toISOString()}; const i = r.offerte.findIndex(x=>x.o === of.o);
    if (i >= 0) r.offerte[i] = Object.assign(r.offerte[i], of); else { r.offerte.push(of); MK.nuove = (MK.nuove||0) + 1; }
    mkInfo = "Offerta di " + mkChi(of.n) + " aggiunta alla tua richiesta di " + giornoIt(r.d) + "."; mkFocus = r.id; }
  else if (o.t === "S") { r = MK.off.find(x=>x.id === o.r);
    if (!r) { r = {id:o.r, d:o.d, g, fl:null, n:String(o.n||"").slice(0,30), tu:turni(o.mio), mio:turni(o.tuo), o:o.o, stato:"offerta", il:new Date().toISOString()}; MK.off.unshift(r); }
    if (r.stato === "applicata") { mkInfo = "Scambio già applicato."; mkFocus = r.id; return true; }
    r.stato = "scelta"; r.tu = turni(o.mio).length ? turni(o.mio) : r.tu; r.n = String(o.n||r.n||"").slice(0,30); MK.nuove = (MK.nuove||0) + 1;
    mkInfo = mkChiM(r.n) + " ha scelto il tuo turno: chiedete l'approvazione alla Sala Operativa, poi tocca Applica."; mkFocus = r.id; }
  else if (o.t === "C") { r = MK.off.find(x=>x.id === o.r); if (r && ["vista", "offerta"].includes(r.stato)) { r.stato = "altro"; MK.nuove = (MK.nuove||0) + 1; } mkInfo = "Il cambio di " + giornoIt(o.d) + " è chiuso: è stata scelta un'altra offerta."; if (r) mkFocus = r.id; }
  else if (o.t === "A") { r = MK.rich.find(x=>x.id === o.r) || MK.off.find(x=>x.id === o.r);
    if (r && r.stato !== "applicata") { if (MK.rich.includes(r)) { r.offerte = r.offerte.filter(x=>x.o !== o.o); if (r.scelta === o.o) { r.scelta = null; r.stato = "aperta"; } } else r.stato = "annullata"; MK.nuove = (MK.nuove||0) + 1; }
    mkInfo = "Scambio di " + giornoIt(o.d) + " annullato" + (o.n ? " da " + o.n : "") + "."; if (r) mkFocus = r.id; }
  else { mkInfo = "Link FerroMercato non riconosciuto."; return false; }
  mkSalva(); return true; }
window.frApriLink = async url => { if (!mkPayloadDi(url)) return false; await mkRicevi(url); if (location.hash !== "#mercato") location.hash = "mercato"; else renderTutto(); return true; };
// --- applica lo scambio sul telefono: i turni nuovi al posto dei miei, il turno di prima conservato nel giorno
function mkApplica(rec, nuovi, con){ if (mkGiorni(rec.d, rec.g).some(assNo)) return;
  const ds = mkGiorni(rec.d, rec.g), il = new Date().toISOString();
  operaG(ds, ()=>ds.forEach((k, i)=>{ const orig = datiDi(k), C = nuovi[i], sc = {id:rec.id, con:con || "", il, orig};
    RFR = RFR.filter(r=>!r.includes(k));
    if (C && !C.ass) { const P = mkProg(C), s = vuoto(k); s.seq = P.attivita.map(daProg); s.orig = clona(s.seq); s.scambio = sc; s.note = "Scambio con " + mkChi(con) + ", applicato il " + dataIt(oggi()); scriviG(k, {s, p:P}); }
    else { const s = Object.assign(vuoto(k), {svuotato:true, scambio:sc, note:"Scambio con " + mkChi(con) + " (riposo), applicato il " + dataIt(oggi())}); scriviG(k, {s, p:null}); } }),
    "Scambio applicato: " + giornoIt(rec.d) + (rec.g > 1 ? " e i giorni dopo" : "") + ".", ds[0]);
  rec.stato = "applicata"; rec.applicata = il; mkSalva(); meseV = ds[0].slice(0,7); location.hash = "mese"; }
function mkRimetti(rec){
  const ds = mkGiorni(rec.d, rec.g); let n = 0;
  operaG(ds, ()=>ds.forEach(k=>{ const {s} = giornoDati(k); const o = s && s.scambio && s.scambio.id === rec.id ? s.scambio.orig : null; if (!o) return; n++;
    scriviG(k, o.s || o.p ? {s:o.s || null, p:o.p || null} : null); }), "Turno originale rimesso: " + giornoIt(rec.d) + ".", ds[0]);
  rec.stato = "rimesso"; mkSalva(); if (!n) msg("Il giorno era già cambiato: niente da rimettere."); meseV = ds[0].slice(0,7); location.hash = "mese"; }
// --- nuova richiesta (menu del giorno nel Mese, Vista turno)
let mkBozza = null;
function mkNuova(k){
  k = dataDi(k); chiudiGio(); const C = mkTurno(k);
  if (!C || C.ass) { msg("In " + giornoIt(k) + " non c'è un turno da mettere su FerroMercato."); return; }
  { const g = MK.rich.find(r=>["aperta", "scelta"].includes(r.stato) && mkGiorni(r.d, r.g).includes(k)); if (g) { mkFocus = g.id; mkInfo = "Questo giorno è già su FerroMercato."; location.hash = "mercato"; return; } }
  mkBozza = {d:k, g:1, fa:hmM(C.i), fz:hmM(C.f)}; mkDisegnaNuova(); apriDlg($("dMk")); }
function mkLeggiBozza(){ const B = mkBozza, ds = mkGiorni(B.d, B.g), tu = ds.map(mkTurno), t = s => { const m = /^(\d\d):(\d\d)$/.exec(s||""); return m ? +m[1]*60 + +m[2] : null; };
  let a = t(B.fa), z = t(B.fz); if (a == null || z == null) return {err:"Scrivi l'ora di inizio e di fine della fascia."};
  z += (B.g - 1)*1440; if (z <= a) z += 1440; return {ds, tu, fl:[a, z]}; }
function mkDisegnaNuova(){
  const C = $("dMkC"), B = mkBozza; C.innerHTML = ""; const R = mkLeggiBozza();
  const n = document.createElement("p"); n.className = "iNota"; n.textContent = "Scegli la fascia oraria in cui vuoi essere libero: i colleghi vedranno se il loro turno la lascia libera. Nel link vanno solo i turni di questi giorni" + (mkNome() ? " e il tuo nome." : "."); C.append(n);
  const gr = document.createElement("div"); gr.className = "fmD";
  const campo = (et, el, cl) => { const w = document.createElement("div"); if (cl) w.className = cl; const l = document.createElement("label"); l.textContent = et; el.id = "mkF" + Math.random().toString(36).slice(2,6); l.htmlFor = el.id; w.append(l, el); gr.append(w); return el; };
  const sg = document.createElement("select"); [1, 2, 3].forEach(i=>{ const o = document.createElement("option"); o.value = i; o.textContent = i === 1 ? "Solo " + giornoIt(B.d) : i + " giorni da " + giornoIt(B.d); sg.append(o); }); sg.value = B.g;
  sg.addEventListener("change", ()=>{ B.g = +sg.value; const R2 = mkLeggiBozza(); if (R2.tu) { const ul = [...R2.tu].reverse().find(x=>x && !x.ass); if (ul) B.fz = hmM(ul.f); } mkDisegnaNuova(); });
  campo("Giorni", sg, "fmPi");
  const ia = document.createElement("input"); ia.type = "time"; ia.value = B.fa; ia.addEventListener("change", ()=>{ B.fa = ia.value; mkDisegnaNuova(); }); campo("Libero dalle", ia);
  const iz = document.createElement("input"); iz.type = "time"; iz.value = B.fz; iz.addEventListener("change", ()=>{ B.fz = iz.value; mkDisegnaNuova(); }); campo(B.g > 1 ? "Alle (ultimo giorno)" : "Alle", iz);
  const nm = document.createElement("input"); nm.type = "text"; nm.maxLength = 30; nm.placeholder = "Facoltativo"; nm.value = MK.nome || ""; nm.addEventListener("change", ()=>{ MK.nome = nm.value.trim(); mkSalva(); }); campo("Il tuo nome (si vede nel link)", nm, "fmPi");
  C.append(gr);
  if (R.err) { const e = document.createElement("p"); e.className = "err"; e.textContent = R.err; C.append(e); $("bMkOk").disabled = true; return; }
  $("bMkOk").disabled = !R.tu.some(x=>x && !x.ass) || R.tu.some(x=>x && x.ass);
  if (R.tu.some(x=>x && x.ass)) { const e = document.createElement("p"); e.className = "err"; e.textContent = "In questi giorni c'è un'assenza: togli il giorno dalla richiesta."; C.append(e); }
  const box = document.createElement("div"); box.className = "fmC"; mkScala(box); mkRighe(box, R.ds, "Tuo turno", R.tu, R.fl); C.append(box);
  const fa = mkFascia(R.fl, R.ds[0], []), sp = document.createElement("p"); sp.className = "fmMut"; sp.textContent = "Fascia: dalle " + hmM(R.fl[0]) + " alle " + hmM(R.fl[1]) + (R.fl[1] > 1440 ? " del " + oraDi(R.ds[0], R.fl[1]).getDate() : "") + ". Il riquadro tratteggiato è la fascia da liberare."; if (!fa.length) C.append(sp);
}
$("bMkX").addEventListener("click", ()=>$("dMk").close());
$("bMkOk").addEventListener("click", async ()=>{ const R = mkLeggiBozza(); if (R.err) return;
  const rec = {id:mkId(), d:mkBozza.d, g:mkBozza.g, fl:R.fl, tu:R.tu, stato:"aperta", offerte:[], il:new Date().toISOString()};
  MK.rich.unshift(rec); mkSalva(); $("dMk").close(); mkFocus = rec.id; location.hash = "mercato"; await mkInvia("R", rec); renderTutto(); });
// --- pagina FerroMercato
const MK_STATI = {aperta:["In attesa di offerte", "att"], scelta:["In attesa della Sala Operativa", "att"], applicata:["Scambio applicato", "ok"], rimesso:["Turno originale rimesso", ""], annullata:["Annullata", ""],
  vista:["Da valutare", "att"], offerta:["Offerta inviata", ""], altro:["Scelto un altro collega", ""]};
const mkAttive = () => MK.rich.filter(r=>["aperta", "scelta"].includes(r.stato)).concat(MK.off.filter(r=>["vista", "offerta", "scelta"].includes(r.stato)));
const mkGiorniAttivi = () => new Set(mkAttive().flatMap(r=>mkGiorni(r.d, r.g)));
function mkBottone(box, t, fn, cl){ const b = document.createElement("button"); b.type = "button"; b.className = "sm" + (cl ? " " + cl : ""); b.textContent = t; b.addEventListener("click", fn); box.append(b); return b; }
function renderMercato(){
  const L = $("fmL"); L.textContent = ""; let verde = false; const prendiVerde = () => { if (verde) return ""; verde = true; return "go"; };
  const inf = $("fmIn"); inf.textContent = ""; if (mkInfo) { const d = document.createElement("div"); d.textContent = mkInfo; inf.append(d); }
  MK.nuove = 0; mkSalva(); $("bMkD").hidden = true;
  const ordine = [...MK.rich.map(r=>[r, true]), ...MK.off.map(r=>[r, false])].sort((a, b)=>(b[0].id === mkFocus) - (a[0].id === mkFocus) || String(a[0].d).localeCompare(String(b[0].d)));
  if (!ordine.length) { const p = document.createElement("p"); p.className = "fmMut"; p.textContent = "Nessuno scambio in corso. Per chiedere un cambio tieni premuto un giorno nel Mese (o apri il turno) e scegli Metti su FerroMercato."; L.append(p); }
  ordine.forEach(([r, mia])=>{ const ds = mkGiorni(r.d, r.g), c = document.createElement("div"); c.className = "fmC" + (r.id === mkFocus ? " fmF" : ""); c.id = "fm_" + r.id;
    const h = document.createElement("h2"); h.textContent = (mia ? "Tua richiesta · " : "Richiesta di " + mkChi(r.n) + " · ") + giornoIt(r.d) + (r.g > 1 ? " (" + r.g + " giorni)" : ""); c.append(h);
    const st = MK_STATI[r.stato] || [r.stato, ""], sp = document.createElement("span"); sp.className = "fmSt " + st[1]; sp.textContent = st[0] + (mia && r.stato === "aperta" ? " · " + r.offerte.length + (r.offerte.length === 1 ? " offerta" : " offerte") : ""); c.append(sp);
    if (r.fl) { const p = document.createElement("p"); p.textContent = "Fascia da liberare: dalle " + hmM(r.fl[0]) + " alle " + hmM(r.fl[1]) + (r.fl[1] > 1440 ? " del " + oraDi(r.d, r.fl[1]).getDate() : "") + "."; c.append(p); }
    const bt = document.createElement("div"); bt.className = "fmBt";
    if (mia) { // chi richiede: il suo turno sopra, le offerte sotto (comparatore)
      const ch = r.offerte.find(x=>x.o === r.scelta);
      mkScala(c); mkRighe(c, ds, "Tuo turno", r.tu, r.fl, "da dare");
      const lista = r.stato === "aperta" ? r.offerte : ch ? [ch] : [];
      const es = lista.map(of=>({of, E: mkEsame(ds, r.tu, of.tu, r.fl, of.tu)})).sort((a, b)=>(b.E.ok - a.E.ok) || (b.E.pulito - a.E.pulito) || (b.E.de - a.E.de));
      es.forEach(({of, E})=>{ const o = document.createElement("div"); o.className = "fmO" + (E.ok ? "" : " fmNo"); mkRighe(o, ds, mkChi(of.n), of.tu, r.fl, "offre"); mkEsito(o, E);
        if (r.stato === "aperta") { const b2 = document.createElement("div"); b2.className = "fmBt";
          const b = mkBottone(b2, "Scelgo questo", async ()=>{ if ((E.cc.length || E.lim.length) && !doppio(b, "Ci sono avvisi: tocca ancora per scegliere")) return;
            r.scelta = of.o; r.stato = "scelta"; r.sceltaIl = new Date().toISOString(); mkSalva(); mkFocus = r.id; renderTutto(); await mkInvia("S", r, of); }); b.disabled = !E.ok; o.append(b2); }
        c.append(o); });
      if (r.stato === "aperta" && !r.offerte.length) { const p = document.createElement("p"); p.className = "fmMut"; p.textContent = "Ancora nessuna offerta. Quando un collega ti manda il suo link, aprilo: l'offerta compare qui."; c.append(p); }
      if (r.stato === "aperta") { mkBottone(bt, "Condividi di nuovo", ()=>mkInvia("R", r)); const b = mkBottone(bt, "Ritira la richiesta", ()=>{ if (!doppio(b, "Tocca ancora per ritirarla")) return; r.stato = "annullata"; mkSalva(); renderTutto(); }); }
      if (r.stato === "scelta" && ch) { const p = document.createElement("p"); p.textContent = "Hai scelto " + mkChi(ch.n) + ". Chiedete l'approvazione alla Sala Operativa; quando arriva tocca Applica (anche " + mkChi(ch.n) + " lo fa sul suo telefono)."; c.append(p);
        mkBottone(bt, "Applica", ()=>mkApplica(r, ch.tu, ch.n), prendiVerde()); mkBottone(bt, "Rimanda la conferma", ()=>mkInvia("S", r, ch)); mkBottone(bt, "Avvisa il gruppo: chiusa", ()=>mkInvia("C", r));
        const b = mkBottone(bt, "Annulla scambio", async ()=>{ if (!doppio(b, "Tocca ancora per annullare")) return; r.stato = "aperta"; r.scelta = null; mkSalva(); renderTutto(); await mkInvia("A", r, ch); }); } }
    else { // chi riceve: la richiesta del collega e il proprio turno di quei giorni
      if (r.stato === "vista") r.mio = ds.map(mkTurno);
      mkScala(c); mkRighe(c, ds, mkChi(r.n), r.tu, r.fl, "chiede"); mkRighe(c, ds, "Tuo turno", r.mio, r.fl, "da offrire");
      if (["vista", "offerta", "scelta"].includes(r.stato)) mkEsito(c, mkEsame(ds, r.mio, r.tu, r.fl, r.mio), "");
      if (r.stato === "vista") { mkBottone(bt, "Offri il mio turno", async ()=>{ r.stato = "offerta"; r.offertaIl = new Date().toISOString(); mkSalva(); renderTutto(); await mkInvia("O", r); }, prendiVerde()); mkBottone(bt, "Non mi interessa", ()=>{ MK.off = MK.off.filter(x=>x !== r); mkSalva(); renderTutto(); }); }
      if (r.stato === "offerta") { mkBottone(bt, "Rimanda l'offerta", ()=>mkInvia("O", r)); mkBottone(bt, "Ritira l'offerta", async ()=>{ r.stato = "annullata"; mkSalva(); renderTutto(); await mkInvia("A", r); }); }
      if (r.stato === "scelta") { const p = document.createElement("p"); p.textContent = mkChiM(r.n) + " ha scelto il tuo turno. Quando la Sala Operativa approva, tocca Applica."; c.append(p);
        mkBottone(bt, "Applica", ()=>mkApplica(r, r.tu, r.n), prendiVerde()); const b = mkBottone(bt, "Annulla scambio", async ()=>{ if (!doppio(b, "Tocca ancora per annullare")) return; r.stato = "annullata"; mkSalva(); renderTutto(); await mkInvia("A", r); }); } }
    if (r.stato === "applicata") { const p = document.createElement("p"); p.textContent = "Applicato il " + dataIt(dataDi(r.applicata || oggi())) + ". Il turno di prima è conservato nel giorno."; c.append(p);
      const b = mkBottone(bt, "Rimetti il turno originale", ()=>{ if (!doppio(b, "Tocca ancora: torna il turno di prima")) return; mkRimetti(r); }); }
    if (["applicata", "rimesso", "annullata", "altro"].includes(r.stato)) mkBottone(bt, "Togli dall'elenco", ()=>{ if (mia) MK.rich = MK.rich.filter(x=>x !== r); else MK.off = MK.off.filter(x=>x !== r); mkSalva(); renderTutto(); });
    if (bt.children.length) c.append(bt); L.append(c); });
  $("fmNome").value = MK.nome || "";
  if (mkFocus) setTimeout(()=>{ const f = $("fm_" + mkFocus); if (f && f.scrollIntoView) f.scrollIntoView({block:"start", behavior:"smooth"}); mkFocus = null; }, 60);
  mkInfo = "";
}
$("fmNome").addEventListener("change", e=>{ MK.nome = e.target.value.trim(); mkSalva(); });
$("fmLkB").addEventListener("click", async ()=>{ const v = $("fmLk").value; if (!v.trim()) return; await mkRicevi(v); $("fmLk").value = ""; renderTutto(); });
$("bMk").addEventListener("click", ()=>{ location.hash = "mercato"; });
$("bMkT").addEventListener("click", ()=>{ if (S) mkNuova(S.data); });
const mkPallino = () => { $("bMkD").hidden = !((MK.nuove||0) > 0 || MK.off.some(r=>r.stato === "scelta" || r.stato === "vista")); }; // pallino: novità arrivate, o scambi che aspettano te
// link aperto nella versione web: ...FerroRegistro/#mk=<codice> (la pagina /m/ ci manda qui)
if (/^#mk=/.test(location.hash)) { const p = location.hash.slice(4); history.replaceState(null, "", location.pathname + location.search + "#mercato"); mkRicevi(p).then(()=>renderTutto()); }

