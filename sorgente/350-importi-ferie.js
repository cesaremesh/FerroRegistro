// ===== Vista Indennità (Cesare 10/12): solo lettura, barre orizzontali in €. Importi e regole dal foglio Indennità del registro (IPOTESI).
// (13/12 sera, Cesare) L: importi e soglie impostabili (Impostazioni della scheda Indennità), predefiniti dal CCNL 22/05/2025 (art. 74-77, 81).
// Salvati sul telefono in localStorage turno.indennita, inclusi in Esporta/Importa. Ore e soglie in ore, importi in €, maggiorazioni in %.
const INDS_KEY = "turno.indennita";
const INDS_BASE = () => ({versione:1, accordo:"CCNL", retribMensile:0, divOra:160, divGiorno:26, strFerDiu:18, strFerNot:35, strFesDiu:35, strFesNot:50, notteDa:22, notteA:6,
  notturno:2.50, pernott:2.80, domenicale:23.50, sogliaDom:2, pasqua:65, festivoPct:35,
  festivi:["01/01","06/01","Pasquetta","25/04","01/05","02/06","29/06","15/08","01/11","08/12","25/12","26/12"],
  turno:2.45, ticket:10, trasferta:42.50, sogliaTrasf:12, forfait:16, sogliaForf:4, pasto:15,
  arSenza:1.60, arCon:2.60, arNotte:1.00, sogliaAR:3, arConfSenza:2.00, arConfCon:3.20, arConfNotte:1.60, oreAssenza:7.6});
// (13/12 sera, Cesare) ACCORDI AZIENDALI: il CCNL è la base; un accordo cambia solo alcuni importi o regole. (24/12) Tra colleghi passa con i Dati base; i vecchi file accordo si aprono ancora con Importa file.
// Applicare un accordo non tocca la retribuzione (voce personale). I preset riportano gli importi pagati oggi da cedolino (13/12).
// La base per straordinario e festivo è una sola per tutti: chi la scrive sa cosa metterci (Cesare 13/12 sera, niente opzione superminimo).
const PERSONALI = ["retribMensile"];
const ACCORDI = {
  CCNL: {nome:"CCNL nazionale (nessun accordo)", v:{}},
  Ossola: {nome:"Ossola", v:{domenicale:25, trasferta:42.50, sogliaTrasf:0}} // domenicale 25 €; trasferta 42,50 € per ogni giorno fuori sede
};
function conAccordo(base, nome, v){ const o = INDS_BASE(); Object.assign(o, v||{}); PERSONALI.forEach(k=>{ o[k] = base[k] || 0; }); o.accordo = nome; return o; }
// (24/12, Cesare) l'accordo pronto ha cambiato nome: chi l'aveva scelto lo ritrova come "Ossola", con gli stessi importi (impronte dei nomi di prima)
const ACC_PRIMA = [193487398, 2045790002, 254382290, 2600547142];
const accImpronta = s => { let n = 5381; for (const c of s.toLowerCase().replace(/[^a-z0-9]/g, "")) n = (n*33 + c.charCodeAt(0)) >>> 0; return n; };
function accNome(s){ return ACC_PRIMA.includes(accImpronta(s)) ? "Ossola" : s; }
function indsNorm(j){ if (!j || typeof j !== "object") return null; const o = INDS_BASE();
  if (typeof j.accordo === "string" && j.accordo.trim()) o.accordo = accNome(j.accordo.trim().slice(0,40));
  for (const k of Object.keys(o)) { if (k === "versione" || k === "accordo") continue;
    if (k === "festivi") { if (Array.isArray(j.festivi)) o.festivi = j.festivi.map(String); }
    else if (typeof j[k] === "number" && isFinite(j[k]) && j[k] >= 0) o[k] = j[k]; }
  o.aggiornato = j.aggiornato || null; return o; }
let INDS = (()=>{ const r = localStorage.getItem(INDS_KEY); let n = null; try { const j = JSON.parse(r||"null"); n = fdConserva(j, indsNorm(j)); } catch(e) {} if (r && !n) fdMettiDaParte(INDS_KEY, r); return n || INDS_BASE(); })(); // (20/12) formato dati stabile
function indsSalva(n){ return perSalva(IMP, n); }
// ===== (24/12, Cesare) NORME E IMPORTI CON LA DATA: ogni turno usa i valori in vigore il giorno in cui inizia, quindi un cambio non tocca i turni passati. =====
// turno.periodi {versione:1, periodi:[{dal:"" | "aaaa-mm-gg", imp, inds}], corretto?}: chiave assente = un solo periodo, quello di turno.impostazioni e turno.indennita.
// IMP e INDS restano i valori in vigore oggi; per il giorno di un turno si usa conGiorno (li scambia mentre gira il calcolo) o impDi/indsDi.
const PER_KEY = "turno.periodi";
function perValidi(L){ // periodi letti dal telefono o da un file: null se non validi
  if (!Array.isArray(L) || !L.length || L.length > 200) return null; const out = [];
  for (const p of L) { const i = p && fdConserva(p.imp, impNorm(p.imp)), n = p && fdConserva(p.inds, indsNorm(p.inds)); if (!i || !n || !(p.dal === "" || /^\d{4}-\d\d-\d\d$/.test(p.dal))) return null; out.push(Object.assign({}, p, {imp:i, inds:n})); }
  out.sort((a, b)=>a.dal < b.dal ? -1 : a.dal > b.dal ? 1 : 0); return out[0].dal === "" && new Set(out.map(p=>p.dal)).size === out.length ? out : null; }
let PER = (()=>{ const r = localStorage.getItem(PER_KEY); if (!r) return null; let j = null, L = null; try { j = JSON.parse(r); L = perValidi(j.periodi); } catch(e) {} if (!L) fdMettiDaParte(PER_KEY, r); return L && L.length > 1 ? L : null; })();
let perIn = 0, perSopra = {}; // dentro un conGiorno; valori di prova che valgono sopra a quelli del giorno
function perAt(L, k){ let r = L[0]; for (const p of L) if (p.dal <= k) r = p; return r; }
function perLista(){ return PER || [{dal:"", imp:IMP, inds:INDS}]; }
function perDi(k){ if (!PER) return {imp:IMP, inds:INDS}; const p = perDi0(k); return typeof avSopra === "function" ? Object.assign({}, p, {imp:avSopra(p.imp)}) : p; }
function perDi0(k){ const p = perAt(PER, k ? dataDi(k) : oggi()), {i, n} = perSopra; if (!i && !n) return p;
  return {dal:p.dal, imp: i ? Object.assign({}, p.imp, i, i.giorni ? {giorni:Object.assign({}, p.imp.giorni, i.giorni)} : {}) : p.imp, inds: n ? Object.assign({}, p.inds, n) : p.inds}; }
function impDi(k){ return perDi(k).imp; }
function indsDi(k){ return perDi(k).inds; }
function conGiorno(k, fn){ if (!PER) return fn(); const p = perDi(k), a = IMP, b = INDS; IMP = p.imp; INDS = p.inds; perIn++; try { return fn(); } finally { IMP = a; INDS = b; perIn--; } }
function conPeriodi(L, fn){ const s = [PER, IMP, INDS], p = perAt(L, oggi()); PER = L.length > 1 ? L : null; IMP = p.imp; INDS = p.inds; avPulisci(); try { return fn(); } finally { [PER, IMP, INDS] = s; avPulisci(); } }
function perProva(cosa, n, fn){ // calcoli con valori di prova: sui giorni di altri periodi si sovrappongono solo le voci cambiate
  const a = IMP, b = INDS, s = perSopra, ora = cosa === "i" ? IMP : INDS, d = {}, dv = (x, y) => JSON.stringify(x) !== JSON.stringify(y);
  if (PER) for (const k of Object.keys(n)) if (dv(n[k], ora[k])) { if (k === "giorni" && ora.giorni) { d.giorni = {}; for (const g of Object.keys(n.giorni)) if (dv(n.giorni[g], ora.giorni[g])) d.giorni[g] = n.giorni[g]; } else d[k] = n[k]; }
  if (cosa === "i") IMP = n; else INDS = n; perSopra = Object.assign({}, s, {[cosa]:d}); avPulisci(); try { return fn(); } finally { IMP = a; INDS = b; perSopra = s; avPulisci(); } }
// al cambio di giorno può cominciare un periodo nuovo: i valori di oggi si aggiornano
function perOggi(){ if (!PER || perIn) return; const p = perAt(PER, oggi()); if (p.imp === IMP && p.inds === INDS) return; const cambia = JSON.stringify([p.imp, p.inds]) !== JSON.stringify([IMP, INDS]); IMP = p.imp; INDS = p.inds;
  if (cambia) { try { localStorage.setItem(IMP_KEY, JSON.stringify(IMP)); localStorage.setItem(INDS_KEY, JSON.stringify(INDS)); } catch(e) {} try { riempiTipi(); } catch(e) {} } }
perOggi();
// ===== (25/12, Cesare) FERIE PERSONALI: turno.ferie {versione:1, anni:{"2026":{giorni?, ap?, aggiornato}}}. giorni = spettanti in quell'anno (senza: minimo del CCNL, art. 30),
// ap = residuo dell'anno prima (senza: lo calcola l'app). I Dati base non le toccano mai. imp.ferieAnno resta nei dati vecchi ma non si usa più. =====
const FER_KEY = "turno.ferie", ferOk = v => typeof v === "number" && isFinite(v) && v >= 0 && v <= 99;
function ferSana(j){ return j && typeof j === "object" && j.anni && typeof j.anni === "object" && !Array.isArray(j.anni) ? j : null; }
let FER = ferSana(fdLeggi(FER_KEY));
function ferScrivi(f){ try { localStorage.setItem(FER_KEY, JSON.stringify(f)); } catch(e) { return false; } FER = f; return true; }
function ferAnno(y){ const a = FER && FER.anni[y]; return a && typeof a === "object" ? a : {}; }
function ferDi(y){ const g = ferAnno(y).giorni; return ferOk(g) ? g : NORM_BASE.ferieAnno; }
function ferUsate(y, tipo){ let n = 0; for (let d = new Date(+y, 0, 1); d.getFullYear() === +y; d.setDate(d.getDate() + 1)) { const i = giornoInfo(kDi(d)); if (i && i.assenza === tipo) n++; } return n; }
function ferResto(y){ const p = +y - 1, u = ferUsate(p, "ferie"); return u || ferOk(ferAnno(p).giorni) ? Math.max(0, ferDi(p) - u) : 0; } // residuo calcolato: solo se dell'anno prima si sa qualcosa
function ferAp(y){ const a = ferAnno(y).ap; return ferOk(a) ? a : ferResto(y); }
// valori diversi dal minimo scritti con le versioni di prima: passano negli anni in cui ci sono turni. Quelli arrivati con la base di un'altra persona no. L = periodi, B = base, gg = giorni
function ferDaPrima(L, B, gg){ const out = {}, N = B && !B.cura && B.el && B.el.norme && B.el.norme.periodi;
  for (const y of new Set([oggi().slice(0, 4), ...gg.map(k=>String(k).slice(0, 4))])) { if (!/^\d{4}$/.test(y)) continue; const k = y + "-12-31", v = perAt(L, k).imp.ferieAnno; let b = null; try { b = perAt(N, k).imp.ferieAnno; } catch(e) {}
    if (ferOk(v) && v !== NORM_BASE.ferieAnno && v !== b) out[y] = {giorni:v, aggiornato:new Date().toISOString()}; } return out; }
function ferUnisci(A){ let n = 0; const f = clona(FER || {versione:1, anni:{}}); for (const y of Object.keys(A || {})) { const a = A[y]; if (!/^\d{4}$/.test(y) || !a || typeof a !== "object") continue; const o = f.anni[y] || (f.anni[y] = {}); for (const k of Object.keys(a)) if (!(k in o)) { o[k] = clona(a[k]); if (k !== "aggiornato") n++; } } if (n && !ferScrivi(f)) throw new DOMException("piena", "QuotaExceededError"); return n; } // da un file: solo quello che qui manca
function ferImporta(j){ let A = null; const alt = j.altri && typeof j.altri === "object" ? j.altri : null;
  try { const f = alt && ferSana(JSON.parse(alt[FER_KEY])); if (f) A = f.anni; } catch(e) {}
  if (!A && j.impostazioni && (!j.schema || alt && Object.keys(alt).some(k=>k !== PER_KEY))) { let L = null, B = null; try { L = perValidi(JSON.parse(alt[PER_KEY]).periodi); } catch(e) {} try { B = JSON.parse(alt["turno.base"]); } catch(e) {} // "Tutti i dati" di una versione di prima
    A = ferDaPrima(L || [{dal:"", imp:j.impostazioni}], B, [...Object.keys(j.servizi || {}), ...Object.keys(j.turni || {})]); }
  return ferUnisci(A); }
if (!FER && !FD.nuovo) { const gg = []; for (let i = 0; i < localStorage.length; i++) { const m = /^turno\.(?:v2|prog)\.(\d{4}-.*)$/.exec(localStorage.key(i)); if (m) gg.push(m[1]); }
  let A = {}; try { A = ferDaPrima(perLista(), fdLeggi("turno.base"), gg); } catch(e) {} ferScrivi({versione:1, anni:A}); }
const PER_IMP = ["sezione", "ruolo", "rsOre", "rsAnno", "nottiAnno", "permAnno", "predefinito", "equipaggi"], PER_INDS = Object.keys(INDS_BASE()).filter(k=>k !== "versione");
// voci diverse tra due coppie {imp, inds}: [{g:"i" norme | "g" limiti tra più giorni | "n" importi, k, a, b}]. L'impresa non cambia i calcoli e non ha data.
function perDiff(A, B){ const out = [], v = (g, k, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) out.push({g, k, a, b}); }; PER_IMP.forEach(k=>v("i", k, A.imp[k], B.imp[k]));
  GIORNI_VOCI.forEach(([k])=>v("g", k, (A.imp.giorni || {})[k], (B.imp.giorni || {})[k])); PER_INDS.forEach(k=>v("n", k, A.inds[k], B.inds[k])); return out; }
const perOgg = (p, g) => g === "i" ? p.imp : g === "n" ? p.inds : p.imp.giorni || (p.imp.giorni = {});
function perUnisci(L){ const out = []; for (const p of L) if (!out.length || perDiff(out[out.length-1], p).length) out.push(p); return out; } // due periodi uguali di fila sono uno solo
function perComponi(date, fn){ return perUnisci([...new Set(["", ...date])].sort().map(d=>{ const x = fn(d); return Object.assign({dal:d}, x, {dal:d, imp:clona(x.imp), inds:clona(x.inds)}); })); }
// periodi con le voci C cambiate dal giorno "da": fino ad "a", oppure in avanti. In avanti un cambio già previsto per una data futura resta.
function perCon(L, C, da, a){ const lim = da > oggi() ? da : oggi(), date = L.map(p=>p.dal).concat(da, a ? kPiu(a, 1) : []);
  return perComponi(date, d=>{ const p = clona(perAt(L, d)); if (d >= da && (!a || d <= a)) for (const c of C) { const o = perOgg(p, c.g); if (a || d <= lim || JSON.stringify(o[c.k]) === JSON.stringify(c.a)) o[c.k] = clona(c.b); } return p; }); }
// primo giorno che un cambio "da adesso" può toccare: domani se il turno di oggi è già iniziato
function perDa(){ const t = oggi(); return [t, id2(t)].some(k=>baIniziato(giornoDati(k).s)) ? kPiu(t, 1) : t; }
function perTurni(da, a){ const f = perDa(); return baGiorni().filter(k=>{ const g = dataDi(k); return g < f && g >= (da || "") && (!a || g <= a) && !!giornoInfo(k); }); } // giorni passati con un turno o un'assenza
function perScrivi(L, corr, altro){ // salva tutto insieme; se la memoria è piena non cambia niente
  const ks = [IMP_KEY, INDS_KEY, PER_KEY], v = ks.map(k=>localStorage.getItem(k)), p = perAt(L, oggi()), j = Object.assign({}, altro, fdLeggi(PER_KEY)); if (corr !== undefined) { if (corr) j.corretto = corr; else delete j.corretto; }
  try { localStorage.setItem(IMP_KEY, JSON.stringify(p.imp)); localStorage.setItem(INDS_KEY, JSON.stringify(p.inds)); if (L.length > 1 || j.corretto) localStorage.setItem(PER_KEY, JSON.stringify(Object.assign(j, {versione:1, periodi:L}))); else localStorage.removeItem(PER_KEY); }
  catch(e) { ks.forEach((k, i)=>{ try { if (v[i] == null) localStorage.removeItem(k); else localStorage.setItem(k, v[i]); } catch(_) {} }); return false; }
  PER = L.length > 1 ? L : null; IMP = p.imp; INDS = p.inds; try { riempiTipi(); } catch(e) {} return true; }
// salva i valori n, i: senza turni passati valgono da sempre, altrimenti da c.da (di solito perDa()). c = {da, a, rif: periodo da cui si parte, corr}
function perSalva(n, i, c){ c = c || {}; const L = perLista(), rif = c.rif || {imp:IMP, inds:INDS}, C = perDiff(rif, {imp:n, inds:i}), da = c.da != null ? c.da : perTurni().length ? perDa() : "";
  let N = C.length ? perCon(L, C, da, c.a) : L.map(p=>Object.assign({}, p)); const q = perAt(N, oggi()), t = new Date().toISOString();
  if (!c.rif) { q.imp = fdConserva(n, Object.assign({}, n, {giorni:q.imp.giorni}, Object.fromEntries(PER_IMP.map(k=>[k, q.imp[k]])))); q.inds = fdConserva(i, Object.assign({}, i, Object.fromEntries(PER_INDS.map(k=>[k, q.inds[k]])))); N.forEach(p=>{ p.imp.impresa = n.impresa; }); }
  q.imp.aggiornato = q.inds.aggiornato = t; return perScrivi(N, c.corr); }
