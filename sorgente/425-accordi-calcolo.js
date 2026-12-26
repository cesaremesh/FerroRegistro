// ===== (25/12, Cesare) ACCORDI IN VIGORE: dal loro giorno le regole di un accordo entrano nei controlli e i compensi nelle indennità =====
// turno.vigore {versione:1, versioni:[{id, accordo, n, nome, dal, al, regole, ruoli?, sezioni?, creato, aggiornato, dal_qui?, al_qui?}]}: una riga per ogni versione di un accordo. accordo = codice fisso, uguale per tutte le sue versioni.
// dal, al = primo e ultimo giorno (al null = senza fine); dal_qui, al_qui = da quando a quando conta su questo telefono, se diverso, perché i turni già svolti non cambino. Restano qui: nei Dati base non escono.
// ruoli, sezioni = per chi vale, coi codici di RUOLI e SEZ (gli stessi del benvenuto). Assenti = tutti. Conta la categoria che si aveva nel giorno del turno.
// Una versione confermata non si modifica: la modifica nasce come bozza (turno.accordi) e quando si conferma diventa una riga nuova, che chiude quella di prima.
// Una regola: quando (tutte vere) e non tranne (ne basta una) -> allora (limiti più larghi) e compenso. Un turno segue gli accordi del giorno in cui inizia.
const AV_KEY = "turno.vigore";
function avSane(L){ return (Array.isArray(L) ? L : []).filter(r=>r && typeof r === "object" && r.id && r.accordo && /^\d{4}-\d\d-\d\d$/.test(r.dal) && (r.al == null || /^\d{4}-\d\d-\d\d$/.test(r.al)) && Array.isArray(r.regole)).map(r=>"ruoli" in r || "sezioni" in r ? avCateg(Object.assign({}, r), r) : r); }
function avCateg(o, da){ for (const k of ["ruoli", "sezioni"]) { const L = [...new Set((Array.isArray(da[k]) ? da[k] : []).filter(x=>x && typeof x === "string"))].sort(); if (L.length) o[k] = L; else delete o[k]; } return o; }
const avPer = (r, g) => { if (!r.ruoli && !r.sezioni) return true; const I = PER ? perDi0(g).imp : IMP; return (!r.ruoli || r.ruoli.includes(I.ruolo)) && (!r.sezioni || r.sezioni.includes(I.sezione)); };
var AV = avSane((fdLeggi(AV_KEY) || {}).versioni), avIn = 0, avMemo = new Map(), avSopra = null;
const avDal = r => r.dal_qui && r.dal_qui > r.dal ? r.dal_qui : r.dal, avAl = r => r.al_qui || r.al || "9999-12-31", avVale = (r, g) => g >= avDal(r) && g <= avAl(r) && avPer(r, g);
function avPulisci(){ if (!avIn) avMemo = new Map(); }
const avMot = (()=>{
const H = 3600000, num = v => String(Math.round(v*100)/100).replace(".", ",");
const OP = [["più di", "piu"], ["almeno", "min"], ["esattamente", "ug"], ["al massimo", "max"], ["meno di", "meno"], ["tra", "tra"]];
const cent = v => Math.round(v*100)/100;
const cfr = (x, a) => { if (x == null || !isFinite(x)) return false; x = cent(x); const v = +a.v, w = +a.w; return a.op === "piu" ? x > v : a.op === "min" ? x >= v : a.op === "ug" ? x === v : a.op === "meno" ? x < v : a.op === "tra" ? x >= Math.min(v, w) && x <= Math.max(v, w) : x <= v; };
const GIO = [["domenica", "0"], ["lunedì", "1"], ["martedì", "2"], ["mercoledì", "3"], ["giovedì", "4"], ["venerdì", "5"], ["sabato", "6"], ["dal lunedì al venerdì", "lv"], ["sabato o domenica", "we"], ["festivo", "fe"], ["domenica o festivo", "df"], ["prefestivo", "pf"], ["feriale", "la"]];
const ORE = [["di lavoro", "lav"], ["di notte", "not"], ["di domenica", "dom"], ["di festivo", "fes"], ["di condotta", "con"]];
const ORE2 = ORE.concat([["di deroga usata", "der"]]);
const VO = [["il notturno", "notturno"], ["il domenicale", "domenicale"], ["il festivo", "festivo"], ["l'indennità di turno", "turno"], ["la trasferta", "trasferta"], ["l'assenza dalla residenza", "assenza"], ["la pernottazione", "pernott"], ["lo straordinario", "straord"], ["tutte le indennità", "tutte"]];
const IMPO = [["il notturno (ogni ora)", "notturno"], ["il domenicale", "domenicale"], ["la Pasqua", "pasqua"], ["l'indennità di turno", "turno"], ["la trasferta", "trasferta"], ["il forfait di trasferta", "forfait"], ["l'assenza senza RFR (ogni ora)", "arSenza"], ["l'assenza con RFR (ogni ora)", "arCon"], ["la pernottazione", "pernott"]];
const n = (base, min, max) => ({q:"num", base, min:min == null ? 0 : min, max:max == null ? 999 : max});
const s = (voci, base) => ({q:"scelta", voci, base});
const nn = (v, w, max, op) => ({op:s(OP, op || "min"), v:n(v, 0, max), w:n(w, 0, max)});
const PER = [["della settimana", "sett"], ["del mese", "mese"], ["dell'anno", "anno"], ["dall'ultimo riposo settimanale", "rs"]];
const SINO = [["è", "si"], ["non è", "no"]], TIPO = () => TIPI.map(t=>[t[0], t[0]]);
const o = base => ({q:"ora", base}), g = base => ({q:"data", base}), x = (base, ph) => ({q:"testo", base, ph});

const minuti = t => { const m = /^(\d\d):(\d\d)$/.exec(t); return m ? +m[1]*60 + +m[2] : 0; };
const mmgg = t => { const m = /^(\d\d)\/(\d\d)$/.exec(t); return m ? +m[2]*100 + +m[1] : 0; };
const oreDi = (c, q) => q === "lav" ? c.dur : q === "not" ? c.x ? c.x.notM : 0 : q === "dom" ? c.x ? c.x.domM : 0 : q === "fes" ? c.x ? c.x.fesM : 0 : q === "con" ? c.cond : 0;
const piano = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

const eGiorno = (d, v) => { const g1 = d.getDay(), f = eFestivo(d); if (v === "pf") { const q = new Date(d); q.setDate(q.getDate() + 1); return eFestivo(q); }
  return v === "we" ? g1 === 0 || g1 === 6 : v === "lv" ? g1 > 0 && g1 < 6 : v === "fe" ? f : v === "df" ? f || g1 === 0 : v === "la" ? !f && g1 !== 0 : g1 === +v; };
const giorniT = (c, e) => { if (e === "f") return [new Date(c.b.fin - 1)]; if (e !== "t") return [c.g0]; const out = [], d = new Date(c.b.ini); d.setHours(0, 0, 0, 0); for (; d < c.b.fin; d.setDate(d.getDate() + 1)) out.push(new Date(d)); return out; };
function minFascia(b, da, a){ const p = minuti(da), q = minuti(a), d = new Date(b.ini); let m = 0; d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 1);
  for (; d < b.fin; d.setDate(d.getDate() + 1)) { const i = new Date(d), f = new Date(d); i.setHours(0, p); f.setHours(0, q > p ? q : q + 1440); m += Math.max(0, Math.min(b.fin, f) - Math.max(b.ini, i)); } return m/M; }
const minTipo = (c, k) => c.att.reduce((t, q)=>{ if (q.tipo !== k) return t; const i = D(q.inizio) || D(q.p_ini), f = D(q.fine) || D(q.p_fine); return t + (i && f && f > i ? (f - i)/M : +q.dur || 0); }, 0);
const dentroOra = (m, v, w) => v <= w ? m >= v && m <= w : m >= v || m <= w;

const COND = {
  notte: {t:"il turno {v} la fascia 0-5", c:{v:s([["tocca", "si"], ["non tocca", "no"]])}, f:(c, a)=>c.notte === (a.v === "si")},
  ora: {t:"il turno {e}|{op} {v}", c:{e:s([["inizia", "i"], ["finisce", "f"]]), op:s([["prima delle", "p"], ["dalle in poi, ore", "d"], ["tra le", "tra"]]), v:o("06:00"), w:o("08:00")}, f:(c, a)=>{ const d = a.e === "i" ? c.b.ini : c.b.fin, m = d.getHours()*60 + d.getMinutes(); return a.op === "p" ? m < minuti(a.v) : a.op === "tra" ? dentroOra(m, minuti(a.v), minuti(a.w)) : m >= minuti(a.v); }, d:a=>"il turno " + (a.e === "i" ? "inizia " : "finisce ") + (a.op === "p" ? "prima delle " + a.v : a.op === "tra" ? "tra le " + a.v + " e le " + a.w : "dalle " + a.v + " in poi")},
  durata: {t:"il turno dura|{op} {v} ore", c:nn(8, 10, 24, "piu"), f:(c, a)=>cfr(c.dur/60, a)},
  fascia: {t:"ci sono {op} {v} ore|tra le {da} e le {a}", c:{...nn(2, 4, 24), da:o("22:00"), a:o("06:00")}, f:(c, a)=>cfr(minFascia(c.b, a.da, a.a)/60, a)},
  orefascia: {t:"ci sono {op} {v} ore|{q}", c:{...nn(3, 5, 24, "piu"), q:s(ORE)}, f:(c, a)=>cfr(oreDi(c, a.q)/60, a)},
  giorno: {t:"il turno {e} di {v}", c:{e:s([["inizia", "i"], ["finisce", "f"], ["passa", "t"]]), v:s(GIO)}, f:(c, a)=>giorniT(c, a.e).some(d=>eGiorno(d, a.v))},
  date: {t:"la data va dal {da} al {a}", c:{da:g("01/06"), a:g("30/09")}, f:(c, a)=>dentroOra((c.g0.getMonth() + 1)*100 + c.g0.getDate(), mmgg(a.da), mmgg(a.a))},
  attivita: {t:"nel turno {n} {v}", c:{n:s([["c'è", "si"], ["non c'è", "no"]]), v:s(TIPO, "Scorta")}, f:(c, a)=>c.att.some(q=>q.tipo === a.v) === (a.n !== "no")},
  oreatt: {t:"ci sono {op} {v} ore|di {k}", c:{...nn(1, 2, 24), k:s(TIPO, "Attesa")}, f:(c, a)=>cfr(minTipo(c, a.k)/60, a)},
  quanteatt: {t:"ci sono {op} {v}|attività {k}", c:{...nn(2, 3, 50), k:s(TIPO, "Treno")}, f:(c, a)=>cfr(c.att.filter(q=>q.tipo === a.k).length, a)},
  treno: {t:"c'è un treno|con numero che {k} {v}", c:{k:s([["inizia con", "i"], ["è", "u"], ["contiene", "c"]]), v:x("", "Numero")}, f:(c, a)=>{ const v = piano(a.v); return !!v && c.att.some(q=>{ const z = piano(q.treno); return !!z && (a.k === "u" ? z === v : a.k === "c" ? z.includes(v) : z.startsWith(v)); }); }},
  luogo: {t:"il turno {k} {v}", c:{k:s([["passa da", "p"], ["inizia a", "i"], ["finisce a", "f"]]), v:x("", "Località")}, f:(c, a)=>{ const v = piano(a.v), si = z => piano(z).includes(v), L = c.att; return !!v && !!L.length && (a.k === "i" ? si(L[0].da) : a.k === "f" ? si(L[L.length - 1].a || L[L.length - 1].da) : L.some(q=>si(q.da) || si(q.a))); }},
  modulo: {t:"il modulo {n} {v}", c:{n:s(SINO), v:s(()=>IMP.equipaggi.map(e=>[e.nome, e.nome]))}, f:(c, a)=>(c.mec === a.v) === (a.n !== "no")},
  fuori: {t:"il trattamento fuori sede {n}|{v}", c:{n:s(SINO), v:s(()=>Object.entries(FS).map(([k, t])=>[t, k || "no"]), "trasferta")}, f:(c, a)=>((c.fs || "no") === a.v) === (a.n !== "no")},
  riposo: {t:"il riposo {k} è|{op} {v} ore", c:{k:s([["prima", "p"], ["dopo", "d"]]), ...nn(16, 18, 200, "meno")}, f:(c, a)=>cfr(a.k === "d" ? c.gapD : c.gap, a)},
  rs: {t:"il turno è {v}|un riposo settimanale", c:{v:s([["prima di", "p"], ["dopo", "d"]])}, f:(c, a)=>a.v === "p" ? c.rsP : c.rsD},
  rfr: {t:"il turno è {v} un RFR", c:{v:s([["prima di", "p"], ["dopo", "d"]])}, f:(c, a)=>a.v === "p" ? c.rfrP : c.rfrD},
  nottemese: {t:"è {op} la {v}ª notte|{p}", c:{...nn(5, 8, 366), p:s(PER, "mese")}, f:(c, a)=>c.notte && cfr(c.conta("notti", a.p || "mese"), Object.assign({}, a, {op:a.op || "min"}))},
  nottifila: {t:"è {op} la {v}ª notte|di fila", c:nn(2, 3, 31), f:(c, a)=>c.notte && cfr(c.conta("fila"), a)},
  turnon: {t:"è {op} il {v}° turno|{p}", c:{...nn(5, 6, 400), p:s(PER, "sett")}, f:(c, a)=>cfr(c.conta("turni", a.p), a)},
  oretot: {t:"con questo turno|sono {op} {v} ore|{q} {p}", c:{...nn(38, 48, 3000, "piu"), q:s(ORE), p:s(PER, "sett")}, f:(c, a)=>cfr(c.conta(a.q, a.p)/60, a)},
  tutte: {t:"valgono tutte queste", c:{}, m:"L", f:(c, a)=>(a.L || []).every(q=>vera(q, c)), d:a=>(a.L || []).length ? "(" + a.L.map(frase).join(" e ") + ")" : "(nessuna condizione)"},
  unadi: {t:"vale almeno una di queste", c:{}, m:"L", f:(c, a)=>!(a.L || []).length || a.L.some(q=>vera(q, c)), d:a=>(a.L || []).length ? "(" + a.L.map(frase).join(" oppure ") + ")" : "(nessuna condizione)"},
  nonvero: {t:"non è vero che", c:{}, m:"L", f:(c, a)=>!(a.L || []).length || !a.L.every(q=>vera(q, c)), d:a=>(a.L || []).length ? "non è vero che " + a.L.map(frase).join(" e ") : "(nessuna condizione)"}
};
const GRUPPI = [["Orario e durata", ["notte", "ora", "durata", "fascia", "orefascia"]], ["Calendario", ["giorno", "date"]], ["Attività e luoghi", ["attivita", "oreatt", "quanteatt", "treno", "luogo", "modulo", "fuori"]], ["Riposi", ["riposo", "rs", "rfr"]], ["Conteggi", ["nottemese", "nottifila", "turnon", "oretot"]], ["Unire", ["tutte", "unadi", "nonvero"]]];
const G = k => ({leggi:I=>I.giorni ? I.giorni[k] : null, scrivi:(I, v)=>{ I.giorni[k] = v; }});
const E = (k, u) => ({eq:k, u, leggi:(I, c)=>{ const e = I.equipaggi.find(z=>z.nome === (c && c.mec)) || I.equipaggi.find(z=>z.nome === I.predefinito) || I.equipaggi[0], w = e[c && c.notte ? "notturno" : "diurno"][k]; return w == null ? null : w/60; }, scrivi:(I, v)=>{ I.equipaggi.forEach(e=>["diurno", "notturno"].forEach(f=>{ if (e[f][k] != null) e[f][k] = Math.max(e[f][k], Math.round(v*60)); })); }});
const LIM = {
  rgD: {...G("rgD"), giu:true, h:true}, rgN: {...G("rgN"), giu:true, h:true},
  rg2N: {giu:true, h:true, leggi:I=>I.giorni.rg2N || null, scrivi:(I, v)=>{ if (I.giorni.rg2N) I.giorni.rg2N = v; if (I.giorni.rg2NR) I.giorni.rg2NR = Math.min(I.giorni.rg2NR, v); }},
  rfrMin: {...G("rfrMin"), giu:true, h:true}, assMax: {...G("assMax"), h:true}, rfrSomma: {...G("rfrSomma"), h:true},
  nTraRS: G("nTraRS"), nMese: G("nMese"), rfrTraRS: G("rfrTraRS"), rfrMese: G("rfrMese"),
  terzaC: {leggi:I=>I.sezione === "SM" ? 1 : null, scrivi:(I, v)=>{ I.terzaC = v > 1; }}, terzaM: {h:true, leggi:I=>I.sezione === "SM" ? 1 : null, scrivi:(I, v)=>{ I.terzaM = v; }},
  rsOre: {giu:true, h:true, rs:true, leggi:I=>I.rsOre},
  lavoro: {...E("lavoro"), h:true}, condotta: {...E("condotta"), h:true}, fine: {...E("fine"), h:true}
};
const NOMI = {terzaC:"3ª notte di fila", terzaM:"3ª notte nella fascia 0-5", rgD:"riposo dopo un turno diurno", rgN:"riposo dopo una notte", rg2N:"riposo tra due notti di fila", rfrMin:"RFR", assMax:"assenza dalla residenza", rfrSomma:"lavoro di andata e ritorno", nTraRS:"notti tra due riposi settimanali", nMese:"notti nel mese", rfrTraRS:"RFR tra due riposi settimanali", rfrMese:"RFR nel mese", rsOre:"riposo settimanale", lavoro:"lavoro giornaliero", condotta:"condotta effettiva", fine:"fine servizio"};
const FLE = {
  riposo: {t:"il riposo {k}|può scendere a {v} ore", c:{k:s([["dopo un turno diurno", "rgD"], ["dopo una notte", "rgN"], ["tra due notti di fila", "rg2N"]]), v:n(14, 1, 48)}, k:a=>a.k},
  settim: {t:"il riposo settimanale|può scendere a {v} ore", c:{v:n(35, 12, 72)}, k:()=>"rsOre"},
  lavoro: {t:"il lavoro può arrivare a {v} ore", c:{v:n(9, 1, 16)}, k:()=>"lavoro"},
  condotta: {t:"la condotta può arrivare a {v} ore", c:{v:n(7, 1, 16)}, k:()=>"condotta"},
  fine: {t:"il servizio può finire|entro {v} ore dall'inizio", c:{v:n(11, 1, 18)}, k:()=>"fine"},
  notti: {t:"si possono fare {v} notti|{k}", c:{v:n(4, 1, 31), k:s([["tra due riposi settimanali", "nTraRS"], ["nel mese", "nMese"]])}, k:a=>a.k},
  terza: {t:"la 3ª notte tra due riposi settimanali|può essere di fila", c:{}, k:()=>"terzaC", fisso:2},
  terzaore: {t:"la 3ª notte tra due riposi settimanali|può toccare la fascia 0-5 per {v} ore", c:{v:n(5, 1, 5)}, k:()=>"terzaM"},
  rfrn: {t:"si possono fare {v} RFR|{k}", c:{v:n(3, 1, 31), k:s([["tra due riposi settimanali", "rfrTraRS"], ["nel mese", "rfrMese"]])}, k:a=>a.k},
  rfrmin: {t:"l'RFR può scendere a {v} ore", c:{v:n(6, 1, 24)}, k:()=>"rfrMin"},
  assenza: {t:"con RFR si può stare fuori {v} ore", c:{v:n(26, 1, 72)}, k:()=>"assMax"},
  somma: {t:"andata e ritorno con RFR:|fino a {v} ore di lavoro", c:{v:n(17, 1, 30)}, k:()=>"rfrSomma"},
  volte: {t:"ma non più di {v} volte al mese", c:{v:n(3, 1, 31)}}
};
const COM = {
  pturno: {t:"paga {v} € a turno", c:{v:n(30, 0, 9999)}},
  pora: {t:"paga {v} €|per ogni ora {q}", c:{v:n(3, 0, 999), q:s(ORE2)}},
  pperc: {t:"paga il {v} % della paga oraria|per ogni ora {q}", c:{v:n(20, 0, 500), q:s(ORE2)}},
  pvoce: {t:"aumenta {k}|del {v} %", c:{k:s(VO), v:n(20, 0, 500)}},
  pdive: {t:"porta {k}|a {v} €", c:{k:s(IMPO), v:n(3, 0, 999)}},
  pmese: {t:"paga {v} € una volta al mese", c:{v:n(100, 0, 9999)}},
  priposo: {t:"dà {v} ore di riposo in più", c:{v:n(2, 0, 99)}},
  pmax: {t:"ma non più di {v} € al mese", c:{v:n(200, 0, 99999)}}
};
const TUTTI = {cond:COND, fless:FLE, comp:COM};
const QUALE = t => { const i = t.indexOf("_"); return i < 0 ? null : (TUTTI[t.slice(0, i)] || {})[t.slice(i + 1)]; };
const voci = c => typeof c.voci === "function" ? c.voci() : c.voci;
const etich = (c, v) => { const q = voci(c).find(z=>z[1] === v); return q ? q[0] : String(v); };
function frase(a){ const d = QUALE(a.t); if (!d) return a.t; if (d.d) return d.d(a);
  return d.t.replace(/\|/g, " ").replace(/\{(\w+)\}/g, (_, k)=>{ const c = d.c[k], v = a[k] == null ? c.base || (c.q === "scelta" ? voci(c)[0][1] : "") : a[k]; return c.q === "scelta" ? etich(c, v) : c.q === "num" ? num(+v) + (k === "v" && a.op === "tra" ? " e " + num(+a.w) : "") : v || "…"; }); }
const vera = (a, c) => { const d = QUALE(a.t); return !!d && !!d.f(c, a); };

const maiuscola = t => t.charAt(0).toUpperCase() + t.slice(1);
function inParole(r){ const Q = r.quando || [], F = (r.allora || []).filter(a=>a.t !== "fless_volte"), mx = (r.allora || []).filter(a=>a.t === "fless_volte"), C = r.compenso || [], T = r.tranne || [], out = [];
  out.push(["Quando", Q.length ? Q.map(frase).join(" e ") : "sempre, per ogni turno"]);
  out.push(["Allora", F.length ? F.map(frase).join("; ") + (mx.length ? ", " + mx.map(frase).join(", ") : "") : "nessun limite cambia" + (mx.length ? " (" + mx.map(frase).join(", ") + ")" : "")]);
  out.push(["Compenso", C.length ? C.map(frase).join("; ") + (F.length ? r.paga === "vale" ? " (ogni volta che la regola vale)" : " (solo se la deroga serve davvero)" : "") : "nessuno"]);
  if (T.length) out.push(["Tranne se", T.map(frase).join(" oppure ")]);
  return out; }
function avvisi(r){ const out = [], I = IMP, F = r.allora || [];
  F.forEach(a=>{ const d = QUALE(a.t); if (!d || !d.k) return; const k = d.k(a), L = LIM[k];
    if (L.eq) { const e = I.equipaggi.flatMap(q=>["diurno", "notturno"].map(f=>q[f][L.eq])).filter(v=>v != null); if (!e.length) out.push("Con i moduli impostati non c'è un limite di " + NOMI[k] + "."); else if (+a.v*60 <= Math.min(...e)) out.push(maiuscola(frase(a)) + ": il limite di oggi è già pari o più largo (da " + num(Math.min(...e)/60) + " a " + num(Math.max(...e)/60) + " ore)."); return; }
    const b = L.leggi(I); if (!b) { out.push("Oggi non c'è un limite per: " + NOMI[k] + "."); return; }
    if (L.giu ? +a.v >= b : +a.v <= b) out.push(maiuscola(frase(a)) + ": non cambia niente, il limite di oggi è " + num(b) + (L.h ? " ore" : "") + "."); });
  (r.compenso || []).forEach(a=>{ if (a.t === "comp_pperc" && !INDS.retribMensile) out.push("La paga oraria non è impostata: scrivi la retribuzione mensile in Impostazioni › Retributiva.");
    if (a.q === "der" && !F.some(z=>{ const d = QUALE(z.t); return d && d.k && LIM[d.k(z)].h; })) out.push("Le ore di deroga ci sono solo se in Allora c'è un limite in ore."); });
  if (!F.some(a=>a.t !== "fless_volte") && !(r.compenso || []).length) out.push("La regola è vuota: aggiungi un blocco in Allora o in Compenso.");
  const guarda = a => { if (a.t === "cond_luogo" && !piano(a.v)) out.push("Scrivi la località nella condizione sul luogo."); if (a.t === "cond_treno" && !piano(a.v)) out.push("Scrivi il numero nella condizione sul treno."); (a.L || []).forEach(guarda); };
  [...(r.quando || []), ...(r.tranne || [])].forEach(guarda);
  return [...new Set(out)]; }
const senzaCifre = t => t.replace(/[\d.,:'°ª()→]+/g, "").replace(/\bh\b/g, "").replace(/\s+/g, " ").trim(), firma = V => V.map(v=>senzaCifre(v.t)).sort().join("|");
// turni e intervalli attorno ai mesi chiesti, con quello che serve alle condizioni. BL = turni in ordine
function prepara(mesi, BL){
  const primo = mesi[0] + "-01", [y, m] = mesi[mesi.length - 1].split("-").map(Number), ult = kDi(new Date(y, m, 0));
  const T = BL.filter(b=>!b.ass), IV = intervalli(BL), cTr = new Map(), cSo = new Map();
  const tra = (mods, rsP) => { const g1 = {}; for (const k of Object.keys(mods)) if (!LIM[k].eq) g1[k] = mods[k]; const c = JSON.stringify([g1, rsP]); let r = cTr.get(c);
    if (!r) { r = new Map(); conLimiti(g1, rsP, ()=>controlli(BL)).forEach(v=>{ (r.get(v.k) || r.set(v.k, []).get(v.k)).push(v); }); cTr.set(c, r); } return r; };
  const solo = (k, mods) => { const g1 = {}; for (const q of Object.keys(mods)) if (LIM[q].eq) g1[q] = mods[q]; const c = k + JSON.stringify(g1); let r = cSo.get(c); if (!r) { r = conLimiti(g1, null, ()=>irrTurno(k)).V; cSo.set(c, r); } return r; };
  const irr = (k, mods, rsP) => solo(k, mods).concat(tra(mods, rsP).get(k) || []);
  const inizio = [mesi[0].slice(0, 4) + "-01-01", kPiu(primo, -21)].sort()[0]; let U = null; const somme = {};
  const lun = k => { const d = d0Di(k); return kPiu(dataDi(k), -((d.getDay() + 6)%7)); };
  const tutti = () => { if (U) return U; const L = blocchiCtl(inizio, kPiu(ult, 21)), IU = new Map(intervalli(L).map(z=>[z.B.k + (z.rs ? "s" : z.rfr ? "f" : "g"), 1])); let giro = 0, pr = null, fila = 0, ass = false; U = [];
    L.forEach(b=>{ if (b.ass) { ass = true; return; } const stacco = !pr || ass || b.ini - pr.b.fin > 168*H || IU.has(b.k + "s"), rfr = IU.has(b.k + "f"), notte = notturno(b); if (stacco) giro++; fila = notte ? !stacco && !rfr && pr.notte ? fila + 1 : 1 : 0;
      const g1 = dataDi(b.k); pr = {k:b.k, b, notte, fila, per:{sett:lun(b.k), mese:g1.slice(0, 7), anno:g1.slice(0, 4), rs:String(giro)}}; U.push(pr); ass = false; }); return U; };
  const conta = (k, che, p) => { const c1 = che + "|" + p; let w = somme[c1]; if (!w) { w = somme[c1] = new Map(); const q = {}; tutti().forEach(u=>{ if (che === "fila") { w.set(u.k, u.fila); return; } const z = u.per[p]; q[z] = (q[z] || 0) + (che === "turni" ? 1 : che === "notti" ? u.notte ? 1 : 0 : oreDi(leggero(u), che)); w.set(u.k, q[z]); }); } return w.get(k) || 0; };
  const leggero = u => { if (!u.o) { const Tn = turnoDi(u.k); u.o = {dur:(u.b.fin - u.b.ini)/M, cond:condottaDi(u.k), x:Tn ? calcInd(Tn, false) : null}; } return u.o; };
  const turnoDi = k => { const {s: sv, p} = giornoDati(k); if (sv && sv.seq && sv.seq.length) return sv; return p && p.attivita ? Object.assign({}, sv || vuoto(k), {data:k, seq:p.attivita.map(daProg)}) : null; };
  const rsPrima = new Set(IV.filter(z=>z.rs).map(z=>z.B.k)), rsDopo = new Set(IV.filter(z=>z.rs).map(z=>z.A.k)), ore = (p, q) => { const z = p && q ? (q.ini - p.fin)/H : null; return z != null && z >= 0 && z <= 168 ? z : null; };
  const ctx = T.map((b, i)=>{ const {s: sv, p} = giornoDati(b.k), Tn = turnoDi(b.k), me = dataDi(b.k).slice(0, 7), l1 = rfrDi(b.k), I0 = impDi(b.k), P0 = indsDi(b.k);
    return {k:b.k, g:dataDi(b.k), b, me, T:Tn, I0, P0, dentro:mesi.includes(me), notte:notturno(b), conta:(che, p1)=>conta(b.k, che, p1), rsD:rsPrima.has(b.k), rsP:rsDopo.has(b.k), g0:d0Di(b.k), dur:(b.fin - b.ini)/M, gap:ore(T[i-1], b), gapD:ore(b, T[i+1]), mec:conGiorno(b.k, ()=>equip((sv && sv.mec) || (p && p.mec)).nome), cond:condottaDi(b.k), att:Tn ? Tn.seq : [], fs:Tn ? fsDi(Tn) : "", rfrP:!!l1 && l1[0] === b.k, rfrD:!!l1 && l1[1] === b.k, x:Tn ? calcInd(Tn, false) : null}; });
  return {mesi, ctx, IV, irr, solo, tra}; }
// accordi = righe {id, nome, regole, dal, al}. Per ogni turno, in ordine: limiti che si allargano, quali servono davvero, compensi. Il conto "al mese" segue l'ordine dei turni
function calcola(accordi, mesi, BL){ avIn++; try {
  const P = prepara(mesi, BL);
  const R = accordi.flatMap(acc=>(acc.regole || []).map(r=>{ const F = (r.allora || []).map(a=>{ const d = QUALE(a.t); return d && d.k ? {k:d.k(a), v:d.fisso || +a.v} : null; }).filter(Boolean), mx = (r.allora || []).filter(a=>a.t === "fless_volte").map(a=>+a.v), tetto = (r.compenso || []).filter(a=>a.t === "comp_pmax").map(a=>+a.v);
    return {r, acc, F, max:mx.length ? Math.min(...mx) : Infinity, tetto:tetto.length ? Math.min(...tetto) : Infinity, usi:{}, volte:0, euro:0, eM:{}, riposo:0}; }));
  const vale = (q, c) => avVale(q.acc, c.g) && (q.r.quando || []).every(a=>vera(a, c)) && !(q.r.tranne || []).some(a=>vera(a, c));
  const libera = (q, c) => (q.usi[c.me] || 0) < q.max, rsP = {}, usoRs = new Map();
  P.ctx.forEach(c=>{ const iv = P.IV.find(z=>z.B.k === c.k && !z.rs && !z.rfr); if (!iv) return;
    const L = []; R.forEach(q=>q.F.forEach(f=>{ if (f.k === "rsOre" && f.v < c.I0.rsOre && iv.ore >= f.v - 1e-6 && vale(q, c)) L.push([q, f.v]); })); if (!L.length) return;
    usoRs.set(c.k, {L, ore:iv.ore}); });
  const righe = [];
  P.ctx.forEach(c=>{ c.V0 = P.irr(c.k, {}, {});
    const att = R.filter(q=>vale(q, c)), poss = att.filter(q=>libera(q, c)), mods = {}, chi = {};
    poss.forEach(q=>q.F.forEach(f=>{ const L = LIM[f.k]; if (L.rs) return; const b = L.leggi(c.I0, c); if (!b || (L.giu ? f.v >= b : f.v <= b)) return; (chi[f.k] = chi[f.k] || []).push([q, f.v]); mods[f.k] = mods[f.k] == null ? f.v : L.giu ? Math.min(mods[f.k], f.v) : Math.max(mods[f.k], f.v); }));
    const usati = new Map(), segn = (q, k, ore) => { const u = usati.get(q) || usati.set(q, {k:[], ore:0}).get(q); u.k.push(k); u.ore += ore; };
    const rsQ = usoRs.get(c.k); if (rsQ) { const L = rsQ.L.filter(([q])=>libera(q, c)); if (L.length) { const v = Math.max(...L.map(z=>z[1])); rsP[c.k] = v; L.filter(z=>z[1] === v).forEach(([q])=>segn(q, "rsOre", c.I0.rsOre - rsQ.ore)); } }
    const V1 = P.irr(c.k, mods, rsP), f1 = firma(V1);
    for (const k of Object.keys(mods)) { const senza = Object.assign({}, mods); delete senza[k]; const Vs = P.irr(c.k, senza, rsP); if (firma(Vs) === f1 || Vs.length <= V1.length) continue;
      const L = LIM[k], vv = [...new Set(chi[k].map(z=>z[1]))].sort((p, q)=>L.giu ? q - p : p - q), basta = v => firma(P.irr(c.k, Object.assign({}, mods, {[k]:v}), rsP)) === f1, v = vv.find(basta), b = L.leggi(c.I0, c); let ore = 0;
      if (L.h) { let lo = 0, hi = Math.round(Math.abs(b - v)*60); while (lo < hi) { const me = Math.floor((lo + hi)/2); if (basta(L.giu ? b - me/60 : b + me/60)) hi = me; else lo = me + 1; } ore = lo/60; }
      chi[k].filter(z=>z[1] === v).forEach(([q])=>segn(q, k, ore)); }
    c.V1 = V1; c.mods = mods; c.chi = chi; c.usati = usati; c.com = []; if (!c.dentro) { usati.forEach((u, q)=>{ q.usi[c.me] = (q.usi[c.me] || 0) + 1; }); return; }
    c.tra1 = P.tra(mods, rsP).get(c.k) || [];
    const riga = {c, note:[], euro:0, riposo:0};
    att.forEach(q=>{ const u = usati.get(q), der = q.F.length > 0, sempre = q.r.paga === "vale" || !der; if (!u && !(sempre && libera(q, c))) return;
      q.usi[c.me] = (q.usi[c.me] || 0) + 1; q.volte++; let e = 0, rip = 0; const P0 = c.P0, oraP = P0.divOra ? P0.retribMensile/P0.divOra : 0;
      (q.r.compenso || []).forEach(a=>{ const min = z => z === "der" ? (u ? u.ore*60 : 0) : oreDi(c, z); let p = 0;
        if (a.t === "comp_pturno") p = +a.v; else if (a.t === "comp_pora") p = +a.v*min(a.q)/60; else if (a.t === "comp_pperc") p = oraP*(+a.v)/100*min(a.q)/60;
        else if (a.t === "comp_pvoce") p = c.x ? (a.k === "tutte" ? c.x.tot : c.x.v[a.k] || 0)*(+a.v)/100 : 0;
        else if (a.t === "comp_pdive") { if (c.x) { const z = perProva("n", Object.assign({}, P0, {[a.k]:+a.v}), ()=>calcInd(c.T, false)); p = z ? z.tot - c.x.tot : 0; } }
        else if (a.t === "comp_pmese") p = q.usi[c.me] === 1 ? +a.v : 0;
        else if (a.t === "comp_priposo") rip += +a.v;
        e += p; });
      e = r2(e); const gia = q.eM[c.me] || 0; if (gia + e > q.tetto) e = r2(Math.max(0, q.tetto - gia)); q.eM[c.me] = gia + e; q.euro += e; q.riposo += rip; riga.euro += e; riga.riposo += rip;
      const nota = u ? [...new Set(u.k)].map(k=>NOMI[k]).join(", ") + (u.ore > .008 ? " (" + mins(u.ore*60) + ")" : "") : ""; if (e || rip) c.com.push({q, euro:e, riposo:rip});
      riga.note.push({q, t:q.r.nome + (nota ? ": " + nota : "")}); });
    if (riga.note.length) righe.push(riga); });
  return {mesi, ctx:P.ctx, R, righe, rsP}; } finally { avIn--; } }
return {COND, FLE, COM, TUTTI, GRUPPI, LIM, NOMI, QUALE, voci, frase, inParole, avvisi, piano, maiuscola, num, senzaCifre, calcola}; })();
// limiti più larghi mentre gira fn: mods {limite: valore}, rsP {turno: ore di riposo settimanale}
function conLimiti(mods, rsP, fn){ const ks = Object.keys(mods || {}); if (!ks.length && !(rsP && Object.keys(rsP).length)) return fn(); const s = avSopra, a = IMP, W = new WeakMap();
  avSopra = I => { let v = W.get(I); if (!v) { v = clona(I); if (v.giorni) ks.forEach(k=>{ if (avMot.LIM[k].scrivi) avMot.LIM[k].scrivi(v, mods[k]); }); if (rsP) v.rsP = clona(rsP); W.set(I, v); W.set(v, v); } return v; };
  IMP = avSopra(IMP); try { return fn(); } finally { IMP = a; avSopra = s; } }
const avRighe = () => AV.filter(r=>avDal(r) <= avAl(r)), avHa = f => AV.some(r=>r.regole.some(q=>(q.allora || []).some(a=>f ? a.t === f : a.t !== "fless_volte")));
// risultato di un mese: fatto una volta per giro di schermo. BL = turni da controllare (senza: quelli salvati)
function avMese(me, BL){ if (avIn || !AV.length) return null; const [y, m] = me.split("-").map(Number), k0 = me + "-01", k1 = kDi(new Date(y, m, 0)), da = kPiu(k0, -21), a = kPiu(k1, 21), L = avRighe().filter(r=>avDal(r) <= a && avAl(r) >= da); if (!L.length) return null;
  const B = BL ? BL.filter(b=>dataDi(b.k) >= da && dataDi(b.k) <= a) : blocchiCtl(da, a), c = me + B.map(b=>b.k + +b.ini + "_" + +b.fin).join("|"); let r = avMemo.get(c); if (r) return r;
  r = avMot.calcola(L, [me], B); r.di = new Map(r.ctx.filter(q=>q.dentro).map(q=>[q.k, q])); if (!avMemo.size) setTimeout(avPulisci, 0); avMemo.set(c, r); return r; }
function avTurno(k, BL){ const g = dataDi(k); if (avIn || !/^\d{4}-\d\d-\d\d/.test(g) || !AV.some(r=>avVale(r, g))) return null; const r = avMese(g.slice(0, 7), BL); return r && r.di.get(k) || null; }
// controlli su più giorni con gli accordi: V = segnalazioni col solo contratto
function avControlli(V, BL){ if (avIn || !AV.length || !avHa()) return V; const mm = new Set(V.map(v=>v.g.slice(0, 7))); if (avHa("fless_settim")) BL.forEach(b=>mm.add(meseDi(b))); let out = V;
  for (const me of mm) { const r = avMese(me, BL); if (!r) continue; out = out.filter(v=>!r.di.has(v.k)); r.di.forEach(c=>{ const prima = new Set(c.V0.map(v=>v.t)), nomi = [...new Set(Object.values(c.chi).flat().map(([q])=>q.acc.nome))];
      out.push(...c.tra1.map(v=>prima.has(v.t) || !nomi.length ? v : Object.assign({}, v, {cit:v.cit + ", con l'accordo " + nomi.join(" e ")}))); }); }
  return out === V ? V : out.sort((a, b)=>a.g < b.g ? -1 : a.g > b.g ? 1 : 0); }
function avRsP(blk){ if (avIn || !AV.length || !avHa("fless_settim")) return null; const o = {}; for (const me of new Set(blk.map(meseDi))) { const r = avMese(me); if (r) Object.assign(o, r.rsP); } return o; }
function avLimiti(){ const k = S.data, L0 = conGiorno(k, limitiG); if (avIn || S.cassa || !L0 || !avHa()) return L0; const c = avTurno(k); if (!c) return L0; const ks = Object.keys(c.mods).filter(x=>avMot.LIM[x].eq); if (!ks.length) return L0;
  const m = {}; ks.forEach(x=>{ m[x] = c.mods[x]; }); const L = conLimiti(m, null, ()=>conGiorno(k, limitiG)); L.acc = [];
  for (const [x, t, p, d] of [["fine", "Fine servizio massima", hm(L0.fine_max), hm(L.fine_max)], ["lavoro", "Lavoro massimo", mins(L0.d1), mins(L.d1)], ["condotta", "Condotta massima", L0.condotta && mins(L0.condotta), L.condotta && mins(L.condotta)]]) if (c.chi[x] && p !== d) L.acc.push({t:t + " " + d + " invece di " + p, acc:avNomi(c.chi[x].filter(z=>z[1] === m[x]).map(([q])=>q.acc))});
  return L; }
const avNomi = L => [...new Map(L.map(r=>[r.id, {id:r.id, nome:r.nome}])).values()];
// indennità: quello che gli accordi aggiungono al turno T (x = conto del contratto)
function avInd(T, x){ if (!x || avIn || !AV.length || T.virt || T.cassa || !T.data) return x; const c = avTurno(T.data); if (!c || !c.com.length) return x;
  x.acc = c.com.map(z=>({id:z.q.acc.id, nome:z.q.acc.nome, regola:z.q.r.nome, euro:z.euro, riposo:z.riposo})); const e = r2(x.acc.reduce((t, z)=>t + z.euro, 0)); if (e) { x.v.accordi = e; x.tot += e; } return x; }
// quello che un accordo consente in un turno: [{t, cit, acc}]
function avConsente(k){ const c = avTurno(k); if (!c) return []; const f = new Map(); c.V1.forEach(v=>{ const z = avMot.senzaCifre(v.t); f.set(z, (f.get(z) || 0) + 1); }); const A = avNomi([...c.usati.keys()].map(q=>q.acc)); if (!A.length) return [];
  return c.V0.filter(v=>{ const z = avMot.senzaCifre(v.t), n = f.get(z) || 0; if (n) f.set(z, n - 1); return !n; }).map(v=>({t:v.t, cit:v.cit, acc:A})); }
function avScrivi(L, tolti){ const v = fdLeggi(AV_KEY) || {}; try { localStorage.setItem(AV_KEY, JSON.stringify(Object.assign(v, {versione:1, versioni:L}))); } catch(e) { return false; } AV = L; avPulisci(); if (tolti && tolti.length) dbSicuro(()=>dbEliminati(tolti.map(i=>["accordo", i]), L.map(r=>["accordo", r.id]))); return true; }
function avCon(L, fn){ const s = AV; AV = L; avPulisci(); try { return fn(); } finally { AV = s; avPulisci(); } }

const crOk = () => mkNome() === "RSA";
let crP = null;
function crApri(){ const V = $("vZ"); const via = () => { const id = crDaProvare; crDaProvare = null; if (id) window.frCrea.prova(id); else window.frCrea.disegna(); }; if (window.frCrea && window.frCrea.pronta) return via();
  if (!crP) { V.textContent = "Carico…"; const f = n => new Promise((ok, no)=>{ const e = document.createElement("script"); e.src = "crea/" + n; e.onload = ok; e.onerror = no; document.head.append(e); }), l = document.createElement("link"); l.rel = "stylesheet"; l.href = "crea/crea.css"; document.head.append(l);
    crP = f("blockly.js").then(()=>f("it.js")).then(()=>f("crea.js")).then(()=>{ window.frCrea.avvia(crPonte()); if (location.hash === "#crea") via(); }).catch(e=>{ console.warn(e); crP = null; V.textContent = "Non riesco ad aprire questa pagina."; }); } }
const crPonte = () => ({crOk, curatore, cuPropAccordo, avMot, avInterruttore, avChiedi, avAttivo, avModificato, avVersioni, avStato, avCateg, avCatTesto, avCatApri, perTesto, perAvviso, perTasto, prendi: () => { const v = avVai; avVai = null; return v; }, $, V:$("vZ"), D, M, hm, pad, eur, r2, oreArr, mins, durIt, numIt, giornoIt, MESI, GIORNI, VOCI, TIPI, FS, fsDi, FD_id:fdId, metti:fdMettiDaParte, oggi, kPiu, kDi, d0Di, dataDi, nTurno, id2, eFestivo, giornoDati, giornoInfo, bloccoDi, blocchiCtl, controlli, irrTurno, intervalli, notturno, calcInd, condottaDi, rfrDi, vuoto, daProg, clona, equip, sezDi, doppio, copiaTesto, icona, apriDlg, simBlocca, righe: () => AV, IMP: () => IMP, INDS: () => INDS});
{ const p = window.indietroApp; window.indietroApp = () => (location.hash === "#crea" && window.frCrea && window.frCrea.indietro()) || (p ? p() : false); }

