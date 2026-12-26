// ===== (24/12, Cesare) DATI BASE DELL'IMPRESA: stessi punti e percorsi per tutti, con un file di versione numerata; formato in DATI.md =====
// 1) TURNI SVOLTI: ogni attività conserva la sua copia (a.cop) di nomi, coordinate, percorso, km e località. Mappa turno, km, Analisi e tempi leggono la copia:
//    rinominare, spostare, ridisegnare o eliminare qualcosa dopo non li cambia. Vale finché l'attività stessa non viene modificata (cop.f = firma dei suoi campi).
//    I punti del percorso stanno una volta sola in turno.traccia.<codice> (decimetri, il primo punto e poi le differenze).
// 2) turno.base = la base in uso (el = le sue voci), quella di prima (prec), le tue versioni sostituite (spente) e, per chi la cura, cura.
//    Le voci restano in turno.mappa.imp come sempre: sono della base quelle con un id che sta in turno.base.el, le altre sono personali.
function baTipi(){ return [["poi", "Punto", "punti"], ["linee", "Linea", "linee"], ["manovre", "Manovra", "manovre"], ["camminamenti", "Camminamento", "camminamenti"], ["spostamenti", "Spostamento", "spostamenti"], ["binari", "Binario aggiunto", "binari aggiunti"]]; }
function baFirma(a){ return JSON.stringify([tipoN(a.tipo), a.da || "", a.a || "", a.via || [], a.aria ? 1 : 0, mpRifVal(a.manRif), a.daRif && a.daRif.id || "", a.aRif && a.aRif.id || "", ...(a.lin ? [a.lin.k] : [])]); }
function baVale(a){ return !!(a && a.cop && a.cop.f === baFirma(a)); }
function baHash(t){ let h = 0xdeadbeef, g = 0x41c6ce57; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); h = Math.imul(h ^ c, 2654435761); g = Math.imul(g ^ c, 1597334677); } h = Math.imul(h ^ (h >>> 16), 2246822507) ^ Math.imul(g ^ (g >>> 13), 3266489909); g = Math.imul(g ^ (g >>> 16), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909); return (4294967296*(2097151 & g) + (h >>> 0)).toString(36); }
function baTracciaScrivi(pts){ const v = []; let x = 0, y = 0; for (let i = 0; i < pts.length; i += 2) { const px = Math.round(pts[i]*10), py = Math.round(pts[i+1]*10); v.push(px - x, py - y); x = px; y = py; } const t = JSON.stringify(v), h = baHash(t), k = "turno.traccia." + h; if (localStorage.getItem(k) == null) localStorage.setItem(k, t); return h; }
function baTraccia(h){ const M = MP.baT || (MP.baT = new Map()); if (M.has(h)) return M.get(h); const v = fdLeggi("turno.traccia." + h); let r = null; if (Array.isArray(v) && v.length >= 2 && v.every(n=>typeof n === "number")) { r = []; let x = 0, y = 0; for (let i = 0; i < v.length; i += 2) { x += v[i]; y += v[i+1]; r.push(x/10, y/10); } } M.set(h, r); return r; }
// località di una copia: quella viva se è rimasta uguale, altrimenti una di sola lettura com'era allora
function baStaz(c){ if (!c) return null; const [nome, x, y, t, pid] = c, R = MP.rete; if (R) { const s = R.S.find(s=>s.nome === nome && Math.hypot(s.x - x, s.y - y) < 2); if (s) return s; }
  const M = MP.baS || (MP.baS = new Map()), k = [nome, x, y, t].join("|"); if (!M.has(k)) M.set(k, {i:"cop" + M.size, nome, x, y, t, alias:[], k:mpNorm(nome), ka:[], poi:!!pid, pid:pid || undefined, cop:true}); return M.get(k); }
function baViva(s){ if (!s || !s.cop || !MP.rete) return s; const v = (s.pid && MP.rete.S.find(x=>x.pid === s.pid)) || MP.rete.S.find(x=>x.nome === s.nome); if (v) return v; let b = null, bd = 300; for (const x of MP.rete.S) { const d = Math.hypot(x.x - s.x, x.y - s.y); if (d < bd) { bd = d; b = x; } } return b || s; } // per ridisegnare un turno svolto servono i punti di adesso
function baTratta(a, idx, g){ const c = a.cop.t, m = v => v ? {s:baStaz(v), certo:v[5] !== 0} : null; let pts = c.p ? baTraccia(c.p) : null; const A = m(c.A), B = m(c.B); if (!pts && c.retta) pts = [A.s.x, A.s.y, B.s.x, B.s.y];
  return {a, idx, g, da:c.da, al:c.al, A, B, V:(c.V || []).map(m), km:c.km, pts, retta:!!c.retta, fermo:true, ...(c.col ? {col:c.col} : {}), ...(c.ist ? {ist:c.ist} : {}), ...(c.no ? {noRete:true} : {})}; }
// la copia si usa per i giorni passati e per oggi; in un turno futuro solo se una sua voce è stata tolta dalla base (a.ctl)
function baUsa(a, k){ return !!(baVale(a) && a.cop.t && (dataDi(k) <= oggi() || a.ctl)); }
function baCopia(a, t, poi){ const n = {f:baFirma(a), l:[anLuogo(a.da, a.daRif, poi), anLuogo(a.a, a.aRif, poi)]};
  if (t && t.A && t.B && (t.pts || t.noRete)) { const st = m => m && m.s ? [m.s.nome, Math.round(m.s.x*10)/10, Math.round(m.s.y*10)/10, m.s.t, m.s.pid || 0, m.certo ? 1 : 0] : null;
    n.t = {da:t.da, al:t.al, A:st(t.A), B:st(t.B), km:t.km == null ? null : Math.round(t.km*1000)/1000}; if (t.V && t.V.some(Boolean)) n.t.V = t.V.map(st); if (t.pts) n.t.p = baTracciaScrivi(t.pts); if (t.retta) n.t.retta = 1; if (t.col) n.t.col = t.col; if (t.ist) n.t.ist = t.ist; if (t.noRete) n.t.no = 1; }
  else if (MP_GR[gruppo(a.tipo)] || mpTipoK(a.tipo)) n.manca = 1; // non trovata sulla mappa: si riprova la prossima volta che la mappa è caricata
  return n; }
function baGiorni(){ const v = new Set(); for (let i = 0; i < localStorage.length; i++) { const m = /^turno\.(?:v2|prog)\.(\d{4}-\d\d-\d\d(?:~2)?)$/.exec(localStorage.key(i) || ""); if (m) v.add(m[1]); } return [...v].sort(); }
function baIniziato(s){ return !!(s && s.seq && s.seq.some(a=>a.stato !== "prog")); }
function baVecchio(k, tutti){ const g = dataDi(k), o = oggi(); if (g < o) return true; if (g > o) return false; const s = giornoDati(k).s; return tutti ? baIniziato(s) : !!(s && s.seq && s.seq.length && (s.chiuso || s.seq.every(a=>a.stato === "fatta"))); }
function baAperto(k){ return !!(S && S.data === k && !S.cassa); }
// attività di un giorno che non hanno ancora la copia: {d, L, f} = dato da salvare, attività, "s" o "p"
function baDaCopiare(k, riprova){ let {s, p} = giornoDati(k); if (baAperto(k) && localStorage.getItem(KEY(k)) == null) s = null; /* giorno aperto ma solo programmato: non si crea un effettivo */ if (s && (s.assenza || s.svuotato)) return null; const f = s && s.seq && s.seq.length ? "s" : "p", d = f === "s" ? s : p, L = d && (f === "s" ? d.seq : d.attivita) || [], A = f === "s" ? L : L.map(daProg);
  return A.some(a=>!baVale(a) || (riprova && a.cop.manca)) ? {d, L, A, f} : null; }
function baCopiaGiorno(k){ const F = baDaCopiare(k, true); if (!F) return 0; if (F.f === "s" && baAperto(k) && modifica) return 0; // bozza aperta: dopo il Salva
  const T = new Map(mpTratte(k).map(t=>[t.idx, t])), poi = mpImp().poi || []; let n = 0;
  F.A.forEach((a, i)=>{ if (baVale(a) && !a.cop.manca) return; const c = baCopia(a, T.get(i), poi); if (baVale(a) && c.manca) return; F.L[i].cop = c; if (F.f === "p" && baAperto(k) && S.seq[i] && baFirma(S.seq[i]) === c.f) S.seq[i].cop = c; n++; });
  if (n) localStorage.setItem((F.f === "s" ? KEY : KEYP)(k), JSON.stringify(F.d)); // solo un'aggiunta: aggiornato non cambia, il turno è lo stesso
  return n; }
// dà la copia a tutti i turni svolti che non ce l'hanno (la prima volta tutti quelli già sul telefono); tutti = anche il turno in corso, prima di cambiare la base
function baCongela(tutti){ return baCongelaFa(tutti); }
async function baCongelaFa(tutti){ if (window.frSim || IN_ART) return 0; const ks = baGiorni().filter(k=>baVecchio(k, tutti)); if (!MP.rete && !ks.some(k=>baDaCopiare(k))) return 0; await mpCarica(); let n = 0, i = 0;
  for (const k of ks) { n += baCopiaGiorno(k); if (++i % 8 === 0) await new Promise(r=>setTimeout(r)); } return n; }
var baOra = 0, baTimer = 0;
function baPresto(ms){ clearTimeout(baTimer); baTimer = setTimeout(()=>{ baCongela().catch(e=>console.warn("copia dei turni svolti", e)); }, ms); }
// la stazione scelta a mano per un nome scritto nei turni vale per tutti i giorni: le copie con quel nome si rifanno
function baRifai(testo){ const n = mpNorm(testo); for (const k of baGiorni()) { const F = giornoDati(k), t = (d, L, key) => { let c = false; for (const a of L || []) if (a.cop && a.cop.t && ((!a.daRif && mpNorm(a.da) === n) || (!a.aRif && mpNorm(a.a) === n) || (a.via || []).some(v=>mpNorm(v) === n))) { delete a.cop; c = true; } if (c) try { localStorage.setItem(key, JSON.stringify(d)); } catch(e) {} }; if (F.s) t(F.s, F.s.seq, KEY(k)); if (F.p) t(F.p, F.p.attivita, KEYP(k)); } }
function baSenzaCopia(L){ (L || []).forEach(a=>{ if (a) { delete a.cop; delete a.ctl; } }); } // turno copiato o spostato su un giorno da fare: segue la base
function baTracceDi(giorni){ const o = {}; for (const d of giorni) for (const a of d && (d.seq || d.attivita) || []) { const h = a.cop && a.cop.t && a.cop.t.p, v = h && !o[h] ? fdLeggi("turno.traccia." + h) : null; if (v) o[h] = v; } return o; }

// --- la base ---
function baLeggi(){ const b = fdLeggi("turno.base"); if (!b || typeof b !== "object" || Array.isArray(b) || !b.el) return null; baNomiAcc(b.el); baNomiAcc(b.prec && b.prec.el);
  b.nome = baSenzaNome(IMP.impresa || b.nome); return b; }
// (25/12, Cesare) nei Dati base il nome di prima (riconosciuto dall'impronta, anche con altre parole accanto) non compare più: né a schermo, né nei file, né nei messaggi. Gli altri nomi restano
function baSenzaNome(n){ n = String(n || ""); return n.split(/[^A-Za-z0-9]+/).some(p=>accImpronta(p.slice(0, 3)) === ACC_PRIMA[0]) ? "" : n; }
function baDi(n){ return n ? "ase di " + n : "ase dell'impresa"; } // (25/12, Cesare) il nome è quello dell'impresa scelta nelle impostazioni, anche se la base era nata con un altro
function baNomiAcc(el){ for (const p of el && el.norme && el.norme.periodi || []) if (p && p.inds && typeof p.inds.accordo === "string") p.inds.accordo = accNome(p.inds.accordo); }
function baVuoto(){ return {poi:[], linee:[], manovre:[], camminamenti:[], spostamenti:[], binari:[], sigle:{}}; }
function baNome(k, x){ return k === "poi" ? x.nome : k === "linee" ? mpNomeLinea(x) : k === "binari" ? "Binario aggiunto" : mpNomeK(x); }
// due voci sono uguali se dicono la stessa cosa: non contano dati personali, valori calcolati e il nome di un punto già riconosciuto dal codice
function baConfronta(k, x, y, remap, rin){ const via = new Set(["id", "x", "y", "ult", "tempi", "tempiR", "med", "medR", "unita", "daRif", "aRif", "viaRif", "aggiornato", "viaggi", "viaggiR"]);
  const f = (o, mio) => { const r = {}; for (const c of Object.keys(o).sort()) { if (via.has(c) || c[0] === "_") continue; let v = o[c]; if (v == null || v === "" || v === false || (Array.isArray(v) && !v.length)) continue;
      if ((c === "da" || c === "a") && k !== "poi") { const q = o[c + "Rif"]; v = q && q.id ? "#" + (mio && remap && remap[q.id] || q.id) : mio && rin && rin[v] || v; }
      else if (c === "via") v = v.map(n=>mio && rin && rin[n] || n); else if (c === "vn") v = mio && rin && rin[v] || v; else if (c === "lat" || c === "lon") v = Math.round(v*1e5); else if (c === "tr") v = [mio && rin && rin[v.da] || v.da, mio && rin && rin[v.a] || v.a]; r[c] = v; } return r; };
  const a = f(x, true), b = f(y, false), out = []; for (const c of new Set([...Object.keys(a), ...Object.keys(b)])) { if (["loc", "locDa", "locA", "naz", "col", "mezzo"].includes(c) && (a[c] == null || b[c] == null)) continue; if (JSON.stringify(a[c]) !== JSON.stringify(b[c])) out.push(c); } return out; }
// stessa cosa creata due volte su telefoni diversi (codici diversi)
function baStesso(k, x, y, remap, rin){ if (k === "poi") { const d = Math.hypot(x.x - y.x, x.y - y.y); return (mpNorm(x.nome) === mpNorm(y.nome) && d < 700) || (x.t === y.t && d < 15); }
  if (k === "binari") return JSON.stringify(x.pts) === JSON.stringify(y.pts); const n = v => rin[v] || v, q = {da:n(x.da), a:n(x.a), via:(x.via || []).map(n)};
  if (k === "linee") return mpChiaveGruppo(q) === mpChiaveGruppo(y); return q.da === y.da && q.a === y.a && ((x.nome || "") === (y.nome || "") || JSON.stringify(q.via) === JSON.stringify(y.via || [])); }
// voci della mappa pronte per il file: senza ultima percorrenza né viaggi; delle linee esce solo il tempo medio
function baPulita(k, x, o){ const c = clona(x); for (const v of ["ult", "tempi", "tempiR", "unita", "med", "medR", "viaggi", "viaggiR", "viaRif", "aggiornato"]) delete c[v]; for (const v of Object.keys(c)) if (v[0] === "_") delete c[v];
  if (k === "linee") for (const [n, r] of [["med", false], ["medR", true]]) { const m = mpTempiMedia(x, r); if (m != null) c[n] = Math.round(m); }
  if (k === "poi") { if (!c.loc) { const l = mpPoiLoc(c); if (l) c.loc = l; } if (c.lat == null) Object.assign(c, mpGeo(c.x, c.y)); }
  for (const r of ["daRif", "aRif"]) if (c[r] && c[r].id) { const p = (o.poi || []).find(p=>p.id === c[r].id); if (p) c[r] = {id:p.id, lat:p.lat, lon:p.lon}; } return c; }
function baUsati(el){ const n = new Set(), ids = new Set(); for (const k of ["linee", "manovre", "camminamenti", "spostamenti"]) for (const l of el[k] || []) { for (const v of [l.da, l.a, ...(l.via || []), ...(l.tr ? [l.tr.da, l.tr.a] : [])]) n.add(v); for (const r of [l.daRif, l.aRif]) if (r && r.id) ids.add(r.id); } return p => n.has(p.nome) || ids.has(p.id); }
function baEl(o, fuori){ const el = baVuoto(), f = new Set(fuori || []); for (const [k] of baTipi().slice(1)) el[k] = (k === "linee" ? mpLineeVere(o) : o[k] || []).filter(x=>x && x.id && !f.has(x.id)).map(x=>baPulita(k, x, o));
  const u = baUsati(el); el.poi = (o.poi || []).filter(p=>p && p.id && (!f.has(p.id) || u(p))).map(p=>baPulita("poi", p, o)); el.sigle = clona(o.sigle || {}); return el; }
function baDiff(A, B){ const out = [], min = v => v ? v + " min" : "senza durata"; for (const [k, t] of baTipi()) { const M = new Map((A[k] || []).map(x=>[x.id, x]));
    for (const y of B[k] || []) { const x = M.get(y.id); M.delete(y.id); if (!x) { out.push({s:"n", k, id:y.id, t, x:baNome(k, y) + (y.min ? ", " + min(y.min) : "")}); continue; } const d = baConfronta(k, x, y); if (!d.length) continue;
      const na = baNome(k, x), nb = baNome(k, y), r = []; if (d.includes("lat") || d.includes("lon")) r.push("spostato di " + Math.max(1, Math.round(Math.hypot(x.x - y.x, x.y - y.y)*Math.cos(mpLat(y.y)*Math.PI/180))) + " m"); if (d.some(c=>["da", "a", "via", "aria", "pts"].includes(c))) r.push("percorso nuovo"); if (d.includes("min")) r.push("da " + min(x.min) + " a " + min(y.min)); if (d.some(c=>/^prest|^tr$/.test(c))) r.push("prestazioni nuove"); if (!r.length && na === nb) r.push("dettagli aggiornati");
      out.push({s:"m", k, id:y.id, t, x:(na !== nb ? na + " diventa " + nb : nb) + (r.length ? ": " + r.join(", ") : "")}); }
    for (const x of M.values()) out.push({s:"t", k, id:x.id, t, x:baNome(k, x)}); }
  const a = A.sigle || {}, b = B.sigle || {}; for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) if (a[n] !== b[n]) out.push({s:!a[n] ? "n" : !b[n] ? "t" : "m", k:"sigle", id:n, t:"Sigla", x:n + (a[n] && b[n] ? ": da " + a[n] + " a " + b[n] : ": " + (b[n] || a[n]))}); return out; }
// che cosa diventano le voci del telefono con la base el; non scrive niente
function baPiano(el, o0, B){ const o = clona(o0), vec = B ? B.el : baVuoto(), remap = {}, rin = {}, tolti = new Map(), spente = [], c = {uguali:0, diverse:0, mie:0, nuove:0, tolte:0}, quando = new Date().toISOString(), mieId = {};
  for (const [k] of baTipi()) { const N = el[k] || [], L = o[k] || [], usati = new Set(), out = [], V = new Map((vec[k] || []).map(x=>[x.id, x])), mieIds = new Set(L.map(x=>x && x.id));
    for (const x of L) { if (!x || (k === "linee" && x.unita)) { out.push(x); continue; } let n = N.find(y=>y.id === x.id); if (!n && !V.has(x.id)) n = N.find(y=>!usati.has(y.id) && !mieIds.has(y.id) && baStesso(k, x, y, remap, rin));
      const v = V.get(x.id);
      if (n && !usati.has(n.id)) { usati.add(n.id); if (x.id && x.id !== n.id) remap[x.id] = n.id; if (k === "poi" && x.nome !== n.nome) rin[x.nome] = n.nome;
        if (!baConfronta(k, x, n, remap, rin).length) c.uguali++; else { c.diverse++; if (!v || baConfronta(k, x, v).length) spente.push({k, el:clona(x), quando}); }
        const y = clona(n); if (k === "linee") { const rov = !x.id || x.id !== n.id ? mpChiaveLinea({da:rin[x.da] || x.da, a:rin[x.a] || x.a, via:(x.via || []).map(z=>rin[z] || z)}) !== mpChiaveLinea(n) : x.da !== n.da && x.da === n.a; if (x.ult) y.ult = x.ult; const [p, q] = rov ? [x.tempiR, x.tempi] : [x.tempi, x.tempiR]; if (p) y.tempi = p; if (q) y.tempiR = q; } out.push(y); }
      else if (v && !(k === "poi" && x.nome === o0.base)) { tolti.set(x.id, x); c.tolte++; if (baConfronta(k, x, v).length) spente.push({k, el:clona(x), quando}); } // la tua base operativa non sparisce mai
      else { c.mie++; out.push(x); } }
    for (const y of N) if (!usati.has(y.id)) { out.push(clona(y)); c.nuove++; } o[k] = out; }
  const nId = new Set((el.poi || []).map(p=>p.id)), nNo = new Set((el.poi || []).map(p=>p.nome)); for (const p of o.poi) if (p && !nId.has(p.id) && nNo.has(p.nome)) { const v = p.nome; let n = v + " (mio)", i = 2; while (o.poi.some(q=>q.nome === n)) n = v + " (mio " + i++ + ")"; p.nome = n; mieId[p.id] = n; } // due punti diversi con lo stesso nome: il tuo si riconosce
  const P = new Map(o.poi.filter(Boolean).map(p=>[p.id, p])), nome = n => rin[n] || n;
  const punto = (l, d) => { const r = l[d + "Rif"]; if (r && r.id) { const p = P.get(remap[r.id] || r.id); if (p) { l[d] = p.nome; l[d + "Rif"] = {id:p.id, lat:p.lat, lon:p.lon}; } } else if (l[d]) l[d] = nome(l[d]); };
  for (const k of ["linee", "manovre", "camminamenti", "spostamenti"]) { const N = new Set((el[k] || []).map(x=>x.id)); for (const l of o[k]) { if (!l || N.has(l.id)) continue; punto(l, "da"); punto(l, "a"); if (l.via) l.via = l.via.map(nome); if (l.vn) l.vn = nome(l.vn); if (l.tr) { punto(l.tr, "da"); punto(l.tr, "a"); } } }
  o.base = nome(o.base || ""); o.pref = [...new Set((o.pref || []).map(nome))]; for (const l of el.linee || []) for (const n of [l.da, l.a]) if (!o.pref.includes(n)) o.pref.push(n);
  o.sigle = clona(o.sigle || {}); for (const n in vec.sigle || {}) if (!(el.sigle || {})[n] && o.sigle[n] === vec.sigle[n]) delete o.sigle[n]; Object.assign(o.sigle, el.sigle || {});
  return {o, o0, remap, rin, tolti, spente, c, P, punto, nome}; }
// un'attività da fare con la base nuova: seguono nomi e percorsi, mai gli orari. Voce tolta: resta il percorso di prima e "Da controllare" (a.ctl)
function baAttivita(a, G, t){ const c = clona(a), giaC = c.ctl; if (giaC && baVale(c)) { return c; } delete c.cop; delete c.ctl; const k = mpTipoK(c.tipo), man = []; let ctl = null;
  if (k && c.manRif && c.manRif.id) { const v0 = (G.o0[k] || []).find(l=>l && l.id === c.manRif.id), id = G.remap[c.manRif.id] || c.manRif.id, l = (G.o[k] || []).find(l=>l && l.id === id);
    if (l) { const w = c.manRif.inv ? mpInv(l) : l; c.manRif = {...c.manRif, id}; for (const d of ["da", "a"]) { c[d] = w[d]; const r = w[d + "Rif"]; if (r && r.id) c[d + "Rif"] = clona(r); else delete c[d + "Rif"]; } delete c.std; return c; }
    if (v0) { ctl = baNome(k, v0); delete c.manRif; c.std = ctl; const w = a.manRif.inv ? mpInv(v0) : v0; if ((w.via || []).length) c.via = w.via.slice(); if (k === "manovre" && v0.aria) c.aria = true; } }
  for (const d of ["da", "a"]) { const r = c[d + "Rif"]; if (r && r.id && !G.P.get(G.remap[r.id] || r.id) && G.tolti.has(r.id)) { ctl = ctl || G.tolti.get(r.id).nome; continue; } G.punto(c, d); }
  if (c.via) { const T = new Set([...G.tolti.values()].filter(x=>x.nome).map(x=>x.nome)), q = c.via.find(v=>T.has(v) && ![...G.P.values()].some(p=>p.nome === v)); if (q && !ctl) ctl = q; c.via = c.via.map(G.nome); }
  if (ctl) { c.ctl = {nome:ctl}; if (t) c.cop = baCopia(c, t, G.o0.poi || []); } return c; }
// applica la base: prima la copia ai turni svolti e in corso, poi le voci, poi i turni da fare. O tutto o niente.
function baApplica(el, inf){ return baApplicaFa(el, inf); }
async function baApplicaFa(el, inf){ if (window.frSim) throw new Error("simulazione"); if (S && !S.cassa && !modifica && S.seq.length) salva(true); await baCongela(true); if (window.frCopia) try { await Promise.race([window.frCopia(), new Promise(r=>setTimeout(r, 15000))]); } catch(e) {} // copia completa in Documenti (app Android)
  const B = baLeggi(), o0 = mpImp(), G = baPiano(el, o0, B), W = new Map(), da = [];
  for (const k of baGiorni()) { if (baVecchio(k, true)) continue; const T = new Map(mpTratte(k).map(t=>[t.idx, t])), s = fdLeggi(KEY(k)), p = fdLeggi(KEYP(k)); let n = 0;
    if (s && s.seq && s.seq.length) { const v = JSON.stringify(s); s.seq = s.seq.map((a, i)=>baAttivita(a, G, T.get(i))); if (Array.isArray(s.orig)) s.orig = s.orig.map(a=>baAttivita(a, G)); n = s.seq.filter(a=>a.ctl).length; const w = JSON.stringify(s); if (w !== v) W.set(KEY(k), w); }
    if (p && p.attivita) { const v = JSON.stringify(p), solo = !(s && s.seq && s.seq.length); p.attivita = p.attivita.map((a, i)=>baAttivita(a, G, solo ? T.get(i) : null)); if (solo && !(s && (s.assenza || s.svuotato))) n = p.attivita.filter(a=>a.ctl).length; const w = JSON.stringify(p); if (w !== v) { dbSicuro(()=>dbProg(k, p)); W.set(KEYP(k), JSON.stringify(p)); } }
    if (n) da.push(k); }
  { const C = fdLeggi("turno.cassaforte"); if (C && Array.isArray(C.posti)) { const v = JSON.stringify(C); for (const x of C.posti) if (x && !x.eliminato && !baIniziato(x.s)) { if (x.s && x.s.seq) x.s.seq = x.s.seq.map(a=>baAttivita(a, G)); if (x.s && Array.isArray(x.s.orig)) x.s.orig = x.s.orig.map(a=>baAttivita(a, G)); if (x.p && x.p.attivita) x.p.attivita = x.p.attivita.map(a=>baAttivita(a, G)); } const w = JSON.stringify(C); if (w !== v) W.set("turno.cassaforte", w); } }
  const c = G.o, fine = dbSicuro(()=>dbMappa(c)); W.set(MP_IMPK, JSON.stringify(Object.assign({}, c, {base:c.base || "", raggio:+c.raggio || 0})));
  const vn = B && B.id === inf.id && B.el.norme; if (!el.norme && vn) el = Object.assign({}, el, {norme:vn}); { const va = B && B.id === inf.id && B.el.accordi; if (!el.accordi && va) el = Object.assign({}, el, {accordi:va}); } if (inf.accordi) W.set(AV_KEY, JSON.stringify(Object.assign(fdLeggi(AV_KEY) || {}, {versione:1, versioni:inf.accordi}))); // file di chi non ha ancora le norme nella base
  if (inf.periodi) { const p = perAt(inf.periodi, oggi()), j = fdLeggi(PER_KEY) || {}; p.imp.aggiornato = p.inds.aggiornato = new Date().toISOString(); if (inf.corr) j.corretto = inf.corr; W.set(IMP_KEY, JSON.stringify(p.imp)); W.set(INDS_KEY, JSON.stringify(p.inds)); if (inf.periodi.length > 1 || PER || j.corretto) W.set(PER_KEY, JSON.stringify(Object.assign(j, {versione:1, periodi:inf.periodi}))); }
  const nb = Object.assign({}, B || {}, {versione:1, id:inf.id, nome:inf.nome, v:inf.v, data:inf.data, el:clona(el), spente:[...G.spente, ...(B && B.spente || [])].slice(0, 60)}); if (inf.prec !== undefined) nb.prec = inf.prec; if (B && B.id !== inf.id) for (const k of ["cura", "curaFerma", "ricevuta"]) delete nb[k];
  { const D = cuDati(), c = inf.riprendi ? null : !B || B.id !== inf.id ? cuCopia(B, o0) : null; if (inf.riprendi) { nb.el = inf.riprendi.el; nb.cura = inf.riprendi.cura; delete D.copia; } else if (c) D.copia = c; if (c || inf.riprendi) delete D.base; delete D.prova; D.versione = 1; D.attivo = !!nb.cura; D.aggiornato = dbOra(); W.set(CU_KEY, JSON.stringify(D)); } W.set("turno.base", JSON.stringify(nb));
  const prima = new Map([...W.keys()].map(k=>[k, localStorage.getItem(k)])), vecchie = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith("turno.prima.base.")) vecchie.push(k); } const vp = vecchie.map(k=>[k, localStorage.getItem(k)]);
  try { vecchie.forEach(k=>localStorage.removeItem(k)); prima.forEach((v, k)=>{ if (v != null && k !== "turno.base" && k !== CU_KEY) localStorage.setItem("turno.prima.base." + k.slice(6), v); }); W.forEach((v, k)=>localStorage.setItem(k, v)); }
  catch(e) { prima.forEach((v, k)=>{ localStorage.removeItem("turno.prima.base." + k.slice(6)); if (v == null) localStorage.removeItem(k); else try { localStorage.setItem(k, v); } catch(_) {} }); vp.forEach(([k, v])=>{ try { localStorage.setItem(k, v); } catch(_) {} }); throw e; }
  if (fine) dbSicuro(fine);
  return {c:G.c, da}; }
function baRiparti(testo){ try { sessionStorage.setItem("fr.base", testo); if (BEN && $("dBen").open) sessionStorage.setItem("fr.benv", "1"); } catch(e) {} version++; location.reload(); } // si riparte da dati puliti: nessuna copia vecchia in memoria può riscrivere i turni
function baDaCtl(){ return baGiorni().filter(k=>dataDi(k) >= oggi()).filter(k=>{ const {s, p} = giornoDati(k); if (s && (s.assenza || s.svuotato)) return false; return (s && s.seq && s.seq.length ? s.seq : p && p.attivita || []).some(a=>a.ctl && !a.ctl.ok && a.stato !== "fatta"); }); }

