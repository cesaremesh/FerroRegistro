/* PAGINA ESPORTA: si sceglie cosa mettere nel file */
const MP_ESP = {turni:true, imp:false, mappa:true, poi:true, linee:true, tempi:true, manovre:true, camminamenti:true, spostamenti:true, binari:true, sigle:true, loc:"", da:"", a:""};
function mpEspLoc(){ const o = mpImp(), s = new Set(); if (!MP.rete) return [];
  for (const p of o.poi || []) { const l = mpPoiLoc(p); if (l) s.add(l); }
  for (const k of ["manovre", "camminamenti", "spostamenti"]) for (const l of o[k] || []) for (const n of mpKLoc(l, o)) if (n) s.add(n);
  for (const n of o.pref || []) s.add(n); return [...s].sort((a, b)=>a.localeCompare(b, "it")); }
/* la parte mappa del file: senza mai la data dell'ultima percorrenza (personale); con una località sola, anche i punti dell'altra località usati dai suoi percorsi */
// (25/12, Cesare) dei tempi escono solo la media in minuti e il numero di viaggi, mai giorni e ore. I singoli viaggi restano solo nella copia con tutti i turni, che ha già le stesse date
function mpTempiFuori(c, l, E){ for (const [t, m, n, rov] of [["tempi", "med", "viaggi", false], ["tempiR", "medR", "viaggiR", true]]) { const T = (l[t] || []).filter(x=>!x.fuori), v = E.tempi ? mpTempiMedia(l, rov) : null;
    if (!(E.tempi && E.turni && !E.da && !E.a)) delete c[t]; if (v == null) { delete c[m]; delete c[n]; continue; } c[m] = Math.round(v*10)/10; if ((l[t] || []).length >= 5) c[n] = T.length; } }
function mpEspMappa(E){ const o = mpImp(), d = {app:"ferroregistro-mappa", schema:FD_SCHEMA, esportato:new Date().toISOString()}, L = E.loc, cp = x => JSON.parse(JSON.stringify(x));
  const tocca = l => !L || mpKLoc(l, o).includes(L), usati = new Set();
  for (const k of ["manovre", "camminamenti", "spostamenti"]) { d[k] = E[k] ? (o[k] || []).filter(tocca).map(cp) : []; for (const l of d[k]) for (const n of [l.da, l.a, ...(l.via || [])]) usati.add(n); }
  d.linee = E.linee ? mpLineeVere(o).filter(l=>!L || [l.da, l.a].some(n=>mpLocDiS(mpRisolvi(n), o) === L)).map(l=>{ const c = cp(l); delete c.ult; mpTempiFuori(c, l, E); return c; }) : [];
  for (const l of d.linee) for (const n of [l.da, l.a, ...(l.via || []), ...(l.tr ? [l.tr.da, l.tr.a] : [])]) usati.add(n);
  d.poi = (o.poi || []).filter(p=>(E.poi && (!L || mpPoiLoc(p) === L)) || usati.has(p.nome)).map(p=>{ const c = cp(p); if (!c.loc) { const l = mpPoiLoc(p); if (l) c.loc = l; } return c; });
  d.binari = E.binari ? (o.binari || []).filter(b=>!L || [b.pts[0], b.pts[b.pts.length - 1]].some(p=>{ const v = p && MP.rete ? mpLocPref(mpX(p[1]), mpY(p[0])) : null; return !!v && v.nome === L; })).map(cp) : []; /* (21/12, Cesare) binari aggiunti */
  d.sigle = {}; if (E.sigle) for (const [k, v] of Object.entries(o.sigle || {})) if (!L || k === L || d.poi.some(p=>p.loc === k)) d.sigle[k] = v;
  return d; }
function mpEspConta(E){ const n = {turni:0, giorni:0}, ks = new Set(); if (E.turni) for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); const m = /^turno\.(v2|prog)\.(.+)$/.exec(k || ""); if (!m) continue; const g = m[2].slice(0, 10); if ((E.da && g < E.da) || (E.a && g > E.a)) continue; ks.add(m[2]); if (m[1] === "v2") n.giorni++; else n.turni++; }
  const d = E.mappa ? mpEspMappa(E) : null; return {n, d, ks}; }
function mpSetEsp(C){ const E = MP_ESP, n = document.createElement("p"); n.className = "iNota"; n.textContent = "Scegli cosa mettere nel file: tutto per una copia, oppure solo una parte per un collega (per esempio solo i punti e le manovre di uno scalo). La data dell'ultima percorrenza delle linee non esce mai: è tua. Con la sola mappa, dei tempi escono solo la media e il numero di viaggi."; C.append(n);
  const box = document.createElement("div"); box.className = "sI mpEsp"; C.append(box);
  const spunta = (k, t, sub, dis) => { const l = document.createElement("label"); l.className = "mpEspR" + (sub ? " sub" : ""); const c = document.createElement("input"); c.type = "checkbox"; c.checked = !!E[k]; c.disabled = !!dis; c.addEventListener("change", ()=>{ E[k] = c.checked; disegnaSet(); }); l.append(c, " " + t); box.append(l); return l; };
  spunta("turni", "Turni (programmati e svolti)");
  if (E.turni) { const r = document.createElement("div"); r.className = "mpEspD"; for (const [k, t] of [["da", "Dal"], ["a", "Al"]]) { const lb = document.createElement("label"); lb.textContent = t; const i = document.createElement("input"); i.type = "date"; i.value = E[k]; i.setAttribute("aria-label", t); i.addEventListener("change", ()=>{ E[k] = i.value; disegnaSet(); }); lb.append(i); r.append(lb); } box.append(r);
    const h = document.createElement("small"); h.className = "mpEspH"; h.textContent = "Senza date: tutti i giorni."; box.append(h); }
  spunta("imp", "Impostazioni (normativa, retributiva, notifiche)");
  spunta("mappa", "Mappa");
  if (E.mappa) { spunta("poi", "Punti e segnali bassi", true); spunta("linee", "Linee preferite", true); spunta("tempi", "Tempi di percorrenza delle linee", true, !E.linee); spunta("manovre", "Instradamenti di manovra", true); spunta("camminamenti", "Camminamenti", true); spunta("spostamenti", "Spostamenti", true); spunta("binari", "Binari aggiunti", true); spunta("sigle", "Sigle delle località", true);
    const r = document.createElement("div"); r.className = "r tx"; const lb = document.createElement("label"); lb.htmlFor = "mpEspL"; lb.textContent = "Località"; const sm = document.createElement("small"); sm.textContent = "Solo i punti e i percorsi di una località, con i punti dell'altra località che usano"; lb.append(sm);
    const se = document.createElement("select"); se.id = "mpEspL"; const o0 = document.createElement("option"); o0.value = ""; o0.textContent = "Tutte"; se.append(o0);
    for (const l of mpEspLoc()) { const op = document.createElement("option"); op.value = l; op.textContent = l; se.append(op); } se.value = E.loc; if (se.value !== E.loc) E.loc = "";
    se.addEventListener("change", ()=>{ E.loc = se.value; disegnaSet(); }); r.append(lb, se); box.append(r);
    if (!MP.rete) { const w = document.createElement("p"); w.className = "hint"; w.textContent = "Carico la mappa per le località…"; box.append(w); mpCarica().then(()=>{ if (setPag === "esp") disegnaSet(); }).catch(()=>{ w.textContent = "Mappa non disponibile: le località si scelgono quando è caricata."; }); } }
  const {n: nn, d} = mpEspConta(E), parti = [];
  const pl = (v, a, b) => v + " " + (v === 1 ? a : b); if (E.turni) parti.push(pl(nn.turni, "turno programmato", "turni programmati") + " e " + pl(nn.giorni, "giorno svolto", "giorni svolti")); if (E.imp) parti.push("impostazioni");
  if (d) { const q = [[d.poi.length, "punto", "punti"], [d.linee.length, "linea", "linee"], [d.manovre.length, "manovra", "manovre"], [d.camminamenti.length, "camminamento", "camminamenti"], [d.spostamenti.length, "spostamento", "spostamenti"], [d.binari.length, "binario", "binari"], [Object.keys(d.sigle).length, "sigla", "sigle"]].filter(([v])=>v).map(([v, a, b])=>pl(v, a, b)); parti.push(q.length ? q.join(", ") : "nessun elemento della mappa"); }
  const rp = document.createElement("p"); rp.className = "mpEspT"; rp.setAttribute("role", "status"); rp.textContent = parti.length ? "Esporti: " + parti.join("; ") + "." : "Scegli almeno una voce."; C.append(rp);
  const az = document.createElement("div"); az.className = "btns"; const be = document.createElement("button"); be.type = "button"; be.className = "go"; be.textContent = "Esporta"; be.disabled = !parti.length; be.addEventListener("click", ()=>mpEspFai()); az.append(be); C.append(az); }
function mpEspFai(){ const E = MP_ESP, {d, ks} = mpEspConta(E);
  if (!E.turni && !E.imp && d) { condividi("ferroregistro_mappa" + (E.loc ? "_" + mpNorm(E.loc).replace(/\W+/g, "_") : "") + ".json", new Blob([JSON.stringify(d, null, 1)], {type:"application/json"}), "application/json"); msg("Mappa esportata. Si carica con Importa file (ingranaggio)."); return; }
  const out = {app:"dashboard-attivita", formato:"ferroregistro", versione:1, schema:FD_SCHEMA, esportato:new Date().toISOString(), servizi:{}, turni:{}};
  if (E.turni) for (const k of ks) { for (const [p, dest] of [["turno.v2.", out.servizi], ["turno.prog.", out.turni]]) { const v = localStorage.getItem(p + k); if (v != null) try { dest[k] = JSON.parse(v); } catch(e) {} } }
  { const tr = baTracceDi([...Object.values(out.servizi), ...Object.values(out.turni)]); if (Object.keys(tr).length) out.tracce = tr; }
  if (E.imp) { const senza = i => { const o = Object.assign({}, i); delete o.ferieAnno; return o; }, q = fdLeggi(PER_KEY); /* (25/12) le ferie sono personali */ out.impostazioni = senza(IMP); out.indennita = INDS; out.rfr = RFR;
    if (q && Array.isArray(q.periodi)) { q.periodi.forEach(p=>{ p.imp = senza(p.imp); }); if (q.corretto && Array.isArray(q.corretto.prima)) q.corretto.prima.forEach(p=>{ p.imp = senza(p.imp); }); out.altri = {[PER_KEY]:JSON.stringify(q)}; } }
  if (d) out.mappa = d;
  condividi("ferroregistro_" + oggi() + ".json", new Blob([JSON.stringify(out)], {type:"application/json"}), "application/json"); msg("File esportato: si carica con Importa file (ingranaggio)."); }

/* IMPORTA LA MAPPA: prima si vede cosa entra, poi si unisce (niente si cancella; stesso id = versione nuova; la tua ultima percorrenza resta; i tempi si sommano) */
// (25/12) che cosa succede a ogni elemento del file: n nuovo, a aggiornato, t resta il tuo (più recente), e l'avevi eliminato, d c'è già un punto con quel nome
function mpImpPiano(j, rimetti){ const o = mpImp(), P = new Map(), E = new Map(dbVoci(DB_ELIM).voci.filter(Boolean).map(v=>[v.tipo + "|" + v.id, v.eliminato || ""])), usa = {};
  for (const k of ["linee", "manovre", "camminamenti", "spostamenti", "binari", "poi"]) { const M = Array.isArray(o[k]) ? o[k] : []; usa[k] = []; const serve = k === "poi" ? baUsati(usa) : null;
    for (const x of Array.isArray(j[k]) ? j[k] : []) { if (!x || typeof x !== "object") continue; if (!dbData(x.aggiornato)) delete x.aggiornato; const m = x.id && M.find(y=>y && y.id === x.id), e = x.id && E.get(DB_MAPPA[k] + "|" + x.id); let r = "n";
      if (m) r = m.aggiornato && m.aggiornato > (x.aggiornato || "") && dbFirma(m) !== dbFirma(x) ? "t" : "a"; else if (e && !rimetti && !(x.aggiornato > e) && !(serve && serve(x))) r = "e"; else if (k === "poi" && M.some(y=>y.nome === x.nome)) r = "d"; // un punto usato da un percorso che entra serve
      if (r === "n" || r === "a") usa[k].push(x); P.set(x, r); } }
  return P; }
function mpImpRiep(j, rimetti){ const o = mpImp(), r = [], P = mpImpPiano(j, rimetti); r.tenuti = r.eliminati = 0; for (const v of P.values()) { if (v === "t") r.tenuti++; if (v === "e") r.eliminati++; }
  for (const [k, t] of [["poi", "punti"], ["linee", "linee"], ["manovre", "manovre"], ["camminamenti", "camminamenti"], ["spostamenti", "spostamenti"], ["binari", "binari aggiunti"]]) { const L = Array.isArray(j[k]) ? j[k].map(x=>P.get(x)) : [];
    const nu = L.filter(v=>v === "n").length, ag = L.filter(v=>v === "a").length; if (nu || ag) r.push(t + ": " + [nu ? nu + (nu === 1 ? " nuovo" : " nuovi") : "", ag ? ag + (ag === 1 ? " aggiornato" : " aggiornati") : ""].filter(Boolean).join(", ")); }
  const ns = Object.keys(j.sigle || {}).filter(k=>!(o.sigle || {})[k]).length; if (ns) r.push("sigle: " + ns + " nuove"); return r; }
function mpImpChiedi(j){ MP.impPend = j; MP.impRim = false; if ($("dSet").open) vaiSet("impm"); else apriSet("impm"); }
function mpSetImpm(C){ const j = MP.impPend; if (!j) { vaiSet("root"); return; } const r = mpImpRiep(j, MP.impRim), n = document.createElement("p"); n.className = "iNota";
  n.textContent = "Dal file arrivano questi elementi della mappa. Niente di tuo si cancella: quelli che hai già con lo stesso codice si aggiornano, tranne quelli che hai cambiato tu più di recente; gli altri si aggiungono. La tua data di ultima percorrenza resta la tua; il tempo medio del file vale finché non hai 5 viaggi tuoi."; C.append(n);
  const b = document.createElement("div"); b.className = "sI"; if (!r.length) { const p = document.createElement("p"); p.className = "hint"; p.textContent = "Nel file non c'è niente di nuovo."; b.append(p); } for (const t of r) { const p = document.createElement("p"); p.className = "mpEspR"; p.textContent = t; b.append(p); }
  if (r.tenuti) { const p = document.createElement("p"); p.className = "hint"; p.textContent = r.tenuti === 1 ? "1 resta com'è: il tuo è più recente." : r.tenuti + " restano come sono: i tuoi sono più recenti."; b.append(p); }
  if (r.eliminati || MP.impRim) { const l = document.createElement("label"), c = document.createElement("input"); l.className = "mpEspR"; c.type = "checkbox"; c.id = "mpImpRim"; c.checked = !!MP.impRim; c.addEventListener("change", ()=>{ MP.impRim = c.checked; disegnaSet(); }); l.append(c, " Rimetti anche quelli che avevi eliminato" + (r.eliminati ? " (" + r.eliminati + ")" : "")); b.append(l); } C.append(b);
  const az = document.createElement("div"); az.className = "btns"; const bn = document.createElement("button"); bn.type = "button"; bn.textContent = "Annulla"; bn.addEventListener("click", ()=>{ MP.impPend = null; vaiSet("root"); });
  const bi = document.createElement("button"); bi.type = "button"; bi.className = "go"; bi.textContent = "Importa"; bi.disabled = !r.length;
  bi.addEventListener("click", ()=>{ const k = mpImporta(j, MP.impRim); MP.impPend = null; bozzaMap = mpImp(); setInfo = "Punti e percorsi importati: " + k + "."; vaiSet("root"); msg("Punti e percorsi importati: " + k + "."); if (location.hash === "#mappa") renderMappa(); }); az.append(bn, bi); C.append(az); }
function mpTempiUnisci(a, b){ const v = [...(a || []), ...(b || [])].filter(t=>t && t.d && t.min > 0), s = new Set(), u = []; for (const t of v.sort((p, q)=>q.d.localeCompare(p.d))) { const k = t.d + "|" + t.min; if (s.has(k)) continue; s.add(k); u.push({...t}); } return mpTempiValuta(u); }
