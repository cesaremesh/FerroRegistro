(function(){
"use strict";
let A = null, ws = null, ORA = null, vista = "blocchi", carico = false, tSalva = null, ultimaReg = null, SIM = null, catSel = "", nuovo = "";
const KEY = "turno.accordi", B = window.Blockly, H = 3600000;
const num = v => String(Math.round(v*100)/100).replace(".", ",");
const adesso = () => new Date().toISOString();
const el = (t, cl, tx) => { const e = document.createElement(t); if (cl) e.className = cl; if (tx != null) e.textContent = tx; return e; };
const bott = (t, fn, cl) => { const b = el("button", cl == null ? "sm" : cl, t); b.type = "button"; b.addEventListener("click", ()=>fn(b)); return b; };
const euro = v => (v < 0 ? "-" : "") + Math.abs(v).toFixed(2).replace(".", ",") + " €", piu = v => (v > 0.004 ? "+" : "") + euro(v);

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
const SINO = [["è", "si"], ["non è", "no"]], TIPO = () => A.TIPI.map(t=>[t[0], t[0]]);
const o = base => ({q:"ora", base}), g = base => ({q:"data", base}), x = (base, ph) => ({q:"testo", base, ph});

const minuti = t => { const m = /^(\d\d):(\d\d)$/.exec(t); return m ? +m[1]*60 + +m[2] : 0; };
const mmgg = t => { const m = /^(\d\d)\/(\d\d)$/.exec(t); return m ? +m[2]*100 + +m[1] : 0; };
const oreDi = (c, q) => q === "lav" ? c.dur : q === "not" ? c.x ? c.x.notM : 0 : q === "dom" ? c.x ? c.x.domM : 0 : q === "fes" ? c.x ? c.x.fesM : 0 : q === "con" ? c.cond : 0;
const piano = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

const eGiorno = (d, v) => { const g1 = d.getDay(), f = A.eFestivo(d); if (v === "pf") { const q = new Date(d); q.setDate(q.getDate() + 1); return A.eFestivo(q); }
  return v === "we" ? g1 === 0 || g1 === 6 : v === "lv" ? g1 > 0 && g1 < 6 : v === "fe" ? f : v === "df" ? f || g1 === 0 : v === "la" ? !f && g1 !== 0 : g1 === +v; };
const giorniT = (c, e) => { if (e === "f") return [new Date(c.b.fin - 1)]; if (e !== "t") return [c.g0]; const out = [], d = new Date(c.b.ini); d.setHours(0, 0, 0, 0); for (; d < c.b.fin; d.setDate(d.getDate() + 1)) out.push(new Date(d)); return out; };
function minFascia(b, da, a){ const p = minuti(da), q = minuti(a), d = new Date(b.ini); let m = 0; d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 1);
  for (; d < b.fin; d.setDate(d.getDate() + 1)) { const i = new Date(d), f = new Date(d); i.setHours(0, p); f.setHours(0, q > p ? q : q + 1440); m += Math.max(0, Math.min(b.fin, f) - Math.max(b.ini, i)); } return m/A.M; }
const minTipo = (c, k) => c.att.reduce((t, q)=>{ if (q.tipo !== k) return t; const i = A.D(q.inizio) || A.D(q.p_ini), f = A.D(q.fine) || A.D(q.p_fine); return t + (i && f && f > i ? (f - i)/A.M : +q.dur || 0); }, 0);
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
  modulo: {t:"il modulo {n} {v}", c:{n:s(SINO), v:s(()=>A.IMP().equipaggi.map(e=>[e.nome, e.nome]))}, f:(c, a)=>(c.mec === a.v) === (a.n !== "no")},
  fuori: {t:"il trattamento fuori sede {n}|{v}", c:{n:s(SINO), v:s(()=>Object.entries(A.FS).map(([k, t])=>[t, k || "no"]), "trasferta")}, f:(c, a)=>((c.fs || "no") === a.v) === (a.n !== "no")},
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
const E = (k, u) => ({eq:k, u, leggi:(I, c)=>{ const e = A.equip(c && c.mec), w = e[c && c.notte ? "notturno" : "diurno"][k]; return w == null ? null : w/60; }, scrivi:(I, v)=>{ I.equipaggi.forEach(e=>["diurno", "notturno"].forEach(f=>{ if (e[f][k] != null) e[f][k] = Math.max(e[f][k], Math.round(v*60)); })); }});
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
function avvisi(r){ const out = [], I = A.IMP(), F = r.allora || [];
  F.forEach(a=>{ const d = QUALE(a.t); if (!d || !d.k) return; const k = d.k(a), L = LIM[k];
    if (L.eq) { const e = I.equipaggi.flatMap(q=>["diurno", "notturno"].map(f=>q[f][L.eq])).filter(v=>v != null); if (!e.length) out.push("Con i moduli impostati non c'è un limite di " + NOMI[k] + "."); else if (+a.v*60 <= Math.min(...e)) out.push(maiuscola(frase(a)) + ": il limite di oggi è già pari o più largo (da " + num(Math.min(...e)/60) + " a " + num(Math.max(...e)/60) + " ore)."); return; }
    const b = L.leggi(I); if (!b) { out.push("Oggi non c'è un limite per: " + NOMI[k] + "."); return; }
    if (L.giu ? +a.v >= b : +a.v <= b) out.push(maiuscola(frase(a)) + ": non cambia niente, il limite di oggi è " + num(b) + (L.h ? " ore" : "") + "."); });
  (r.compenso || []).forEach(a=>{ if (a.t === "comp_pperc" && !A.INDS().retribMensile) out.push("La paga oraria non è impostata: scrivi la retribuzione mensile in Impostazioni › Retributiva.");
    if (a.q === "der" && !F.some(z=>{ const d = QUALE(z.t); return d && d.k && LIM[d.k(z)].h; })) out.push("Le ore di deroga ci sono solo se in Allora c'è un limite in ore."); });
  if (!F.some(a=>a.t !== "fless_volte") && !(r.compenso || []).length) out.push("La regola è vuota: aggiungi un blocco in Allora o in Compenso.");
  const guarda = a => { if (a.t === "cond_luogo" && !piano(a.v)) out.push("Scrivi la località nella condizione sul luogo."); if (a.t === "cond_treno" && !piano(a.v)) out.push("Scrivi il numero nella condizione sul treno."); (a.L || []).forEach(guarda); };
  [...(r.quando || []), ...(r.tranne || [])].forEach(guarda);
  return [...new Set(out)]; }

function leggiTutto(){ const raw = localStorage.getItem(KEY); let v = null; try { v = JSON.parse(raw || "null"); } catch(e) {}
  if (v && Array.isArray(v.accordi)) return v; if (raw) A.metti(KEY, raw); return {versione:1, accordi:[]}; }
let DB = null;
const vivi = () => DB.accordi.filter(a=>!a.eliminato).sort((p, q)=>String(q.aggiornato).localeCompare(String(p.aggiornato)));
function scrivi(){ try { localStorage.setItem(KEY, JSON.stringify(DB)); return true; } catch(e) { return false; } }
function salvaOra(){ clearTimeout(tSalva); tSalva = null; if (!ORA) return; if (ws && vista === "blocchi") daBlocchi(); }
function segna(){ ORA.aggiornato = adesso(); if (!scrivi()) stato("Memoria piena: l'ultima modifica non è salvata."); else stato(""); }
let elStato = null; const stato = t => { if (elStato) { elStato.textContent = t; elStato.hidden = !t; } };

const REG = o => Object.assign({id:A.FD_id("g"), nome:"Regola", quando:[], allora:[], paga:"uso", compenso:[], tranne:[]}, o || {});
const ESEMPI = [
  ["Vuoto", "Una regola da riempire", ()=>[REG({nome:"Regola 1"})]],
  ["Esempio: riposo più corto", "Riposo tra due turni a 12 ore, pagato, mai di domenica", ()=>[REG({nome:"Riposo corto", allora:[{t:"fless_riposo", k:"rgD", v:12}, {t:"fless_volte", v:3}], compenso:[{t:"comp_pturno", v:30}, {t:"comp_pora", v:5, q:"der"}], tranne:[{t:"cond_giorno", v:"df"}]})]],
  ["Esempio: più notti, notturno più alto", "Una notte in più tra due riposi e notturno aumentato", ()=>[REG({nome:"Notte in più", allora:[{t:"fless_notti", v:4, k:"nTraRS"}], compenso:[{t:"comp_pturno", v:50}]}), REG({nome:"Notturno", quando:[{t:"cond_notte", v:"si"}, {t:"cond_nottemese", v:3, p:"mese"}], compenso:[{t:"comp_pvoce", k:"notturno", v:20}]})]]
];

let dlg = null;
function chiedi(tit, nota, val, kind, ok){
  if (!dlg) { dlg = el("dialog", "imp"); dlg.id = "dCrea"; document.body.append(dlg); }
  dlg.textContent = ""; const T = el("div", "iTop"), h = el("h2", "", tit), C = el("div", "iCorpo"), F = el("div", "iFoot"), i = el("input", "crI"), e = el("p", "err"); h.id = "dCreaT"; dlg.setAttribute("aria-labelledby", "dCreaT"); e.hidden = true; e.setAttribute("role", "alert");
  T.append(h); if (nota) C.append(el("p", "iNota", nota)); i.setAttribute("aria-label", tit);
  if (kind.q === "ora") i.type = "time"; else { i.type = "text"; i.maxLength = kind.q === "testo" ? 60 : 8; if (kind.q === "num") i.inputMode = "decimal"; if (kind.ph) i.placeholder = kind.ph; if (kind.q === "data") i.placeholder = "gg/mm"; }
  i.value = kind.q === "num" ? num(+val) : val; C.append(i, e);
  const via = () => dlg.close(), fatto = () => { const r = valida(kind, i.value); if (r == null) { e.textContent = kind.q === "num" ? "Scrivi un numero da " + num(kind.min) + " a " + num(kind.max) + "." : kind.q === "ora" ? "Scrivi un'ora, per esempio 06:00." : kind.q === "data" ? "Scrivi giorno e mese, per esempio 01/06." : "Scrivi un nome."; e.hidden = false; i.focus(); return; } dlg.close(); ok(r); };
  F.append(bott("Annulla", via, ""), bott("OK", fatto, "go")); i.addEventListener("keydown", q=>{ if (q.key === "Enter") { q.preventDefault(); fatto(); } });
  dlg.append(T, C, F); A.apriDlg(dlg); i.focus(); if (i.type === "text") i.select(); }
function valida(k, v){ v = String(v == null ? "" : v).trim();
  if (k.q === "num") { if (!/^\d+([.,]\d+)?$/.test(v)) return null; const z = Math.round(parseFloat(v.replace(",", "."))*100)/100; return z >= k.min && z <= k.max ? z : null; }
  if (k.q === "ora") { const m = /^(\d{1,2})[:.](\d\d)$/.exec(v); return m && +m[1] < 24 && +m[2] < 60 ? A.pad(+m[1]) + ":" + m[2] : null; }
  if (k.q === "data") { const m = /^(\d{1,2})[/.-](\d{1,2})$/.exec(v); return m && +m[2] >= 1 && +m[2] <= 12 && +m[1] >= 1 && +m[1] <= new Date(2024, +m[2], 0).getDate() ? A.pad(+m[1]) + "/" + A.pad(+m[2]) : null; }
  return v || k.vuoto ? v.slice(0, 60) : null; }

class Casella extends B.FieldTextInput {
  constructor(v, kind, nome){ super(B.Field.SKIP_SETUP); this.kind = kind; this.titolo = nome; this.setValue(v); }
  doClassValidation_(v){ if (v == null) return null; if (!this.kind || this.kind.q !== "num") return String(v); const z = parseFloat(String(v).replace(",", ".")); return isFinite(z) ? String(z) : null; }
  getText_(){ const v = this.getValue(); return v == null || v === "" ? (this.kind && this.kind.ph || "…") : this.kind && this.kind.q === "num" ? String(v).replace(".", ",") : String(v); }
  showEditor_(){ const b = this.getSourceBlock(); chiedi(this.titolo, this.kind.q === "testo" ? "" : maiuscola(frase(nodo(b))), this.getValue() || "", this.kind, v=>{ B.Events.setGroup(true); this.setValue(String(v)); B.Events.setGroup(false); }); }
}
const TIT = {num:"Valore", ora:"Ora", data:"Giorno e mese", testo:"Testo"};
function campi(b, d, input){ d.t.split(/(\{\w+\}|\|)/).forEach(p=>{ if (p === "|") { input = b.appendDummyInput(); return; } const m = /^\{(\w+)\}$/.exec(p); if (!m) { if (p.trim()) input.appendField(p.trim()); return; }
  const c = d.c[m[1]]; if (c.q === "scelta") { let f = null; f = new B.FieldDropdown(()=>{ const v = voci(c).slice(), at = f && f.getValue && f.getValue(); if (at && !v.some(z=>z[1] === at)) v.push([String(at), at]); return v; }); input.appendField(f, m[1]); const b0 = c.base || voci(c)[0][1]; try { f.setValue(b0); } catch(e) {} }
  else input.appendField(new Casella(String(c.base), c, c.ph || TIT[c.q]), m[1]); }); }
function forma(b, d, op){ const i = b.getField("v").getParentInput(), c = b.getField("w"); if ((op === "tra") === !!c) return;
  if (c) { b.wUlt = c.getValue(); i.removeField("w"); i.removeField("we"); } else { const p = i.fieldRow.indexOf(b.getField("v")) + 1; i.insertFieldAt(p, "e", "we"); i.insertFieldAt(p + 1, new Casella(String(b.wUlt || d.c.w.base), d.c.w, TIT[d.c.w.q]), "w"); } }
let suggT = null;
function suggerisci(){ const w = document.querySelector("#vZ .crW"); if (!w) return; let h = w.querySelector(".crHint"); if (!h) { h = el("p", "crHint"); h.setAttribute("role", "status"); w.append(h); } h.textContent = "Per usarlo, trascina il blocco verso destra"; h.hidden = false; clearTimeout(suggT); suggT = setTimeout(()=>{ h.hidden = true; }, 2500); }
function gesti(){ const P = B.Gesture.prototype, trascina = P.updateIsDragging, tocco = P.doBlockClick, lungo = P.handleRightClick;
  B.config.flyoutDragRadius = 16;
  P.updateIsDragging = function(ev){ const d = this.currentDragDeltaXY;
    if (this.flyout && !(d.x > 0 && d.x > Math.abs(d.y)) && (!ev || ev.pointerType !== "mouse")) { this.calledUpdateIsDragging = true; this.updateIsDraggingWorkspace(); return; }
    return trascina.call(this, ev); };
  P.doBlockClick = function(){ if (this.flyout) { suggerisci(); return; } return tocco.call(this); };
  P.handleRightClick = function(ev){ if (this.flyout) { ev.preventDefault(); return; } return lungo.call(this, ev); }; }
let fatti = false;
function definisci(){ if (fatti) return; fatti = true; gesti();
  for (const [fam, L] of Object.entries(TUTTI)) for (const [k, d] of Object.entries(L)) B.Blocks[fam + "_" + k] = { init(){
    campi(this, d, this.appendDummyInput()); if (d.c.w) this.getField("op").setValidator(v=>{ forma(this, d, v); }); if (d.m) this.appendStatementInput(d.m).setCheck(fam);
    this.setPreviousStatement(true, fam); this.setNextStatement(true, fam); this.setStyle(fam); } };
  B.Blocks.regola = { init(){
    const et = t => new B.FieldLabel(t, "crEt");
    this.appendDummyInput().appendField(et("REGOLA")).appendField(new Casella("Regola", {q:"testo"}, "Nome della regola"), "nome");
    this.appendDummyInput().appendField(et("QUANDO")).appendField("(tutte vere)"); this.appendStatementInput("quando").setCheck("cond");
    this.appendDummyInput().appendField(et("ALLORA")); this.appendStatementInput("allora").setCheck("fless");
    this.appendDummyInput().appendField(et("COMPENSO")).appendField(new B.FieldDropdown([["se la deroga serve", "uso"], ["ogni volta che vale", "vale"]]), "paga"); this.appendStatementInput("compenso").setCheck("comp");
    this.appendDummyInput().appendField(et("TRANNE SE")).appendField("(ne basta una)"); this.appendStatementInput("tranne").setCheck("cond");
    this.setStyle("regola"); } };
}
const pila = b => { const out = []; for (; b; b = b.getNextBlock()) out.push(nodo(b)); return out; };
function nodo(b){ const d = QUALE(b.type), a = {t:b.type};
  if (d) { for (const [k, c] of Object.entries(d.c)) { const v = b.getFieldValue(k); if (v == null) continue; a[k] = c.q === "num" ? +v : v; } if (d.m) a[d.m] = pila(b.getInputTargetBlock(d.m)); }
  return a; }
function stBlocco(a){ const d = QUALE(a.t); if (!d) return null; const f = {}; for (const k of Object.keys(d.c)) if (a[k] != null) f[k] = String(a[k]);
  const q = {type:a.t, fields:f}; if (d.m && (a[d.m] || []).length) { const p = stPila(a[d.m]); if (p) q.inputs = {[d.m]:{block:p}}; } return q; }
function stPila(L){ let testa = null; for (let i = L.length - 1; i >= 0; i--) { const q = stBlocco(L[i]); if (!q) continue; if (testa) q.next = {block:testa}; testa = q; } return testa; }
const BOCCHE = ["quando", "allora", "compenso", "tranne"];
function stRegola(r){ const q = {type:"regola", id:r.id, fields:{nome:r.nome || "Regola", paga:r.paga || "uso"}, inputs:{}}; BOCCHE.forEach(k=>{ const p = stPila(r[k] || []); if (p) q.inputs[k] = {block:p}; }); return q; }
function daBlocchi(){ const T = ws.getTopBlocks(true), old = new Map((ORA.regole || []).map(r=>[r.id, r]));
  const R = T.filter(b=>b.type === "regola").map(b=>Object.assign({}, old.get(b.id) || {}, {id:b.id, nome:b.getFieldValue("nome"), paga:b.getFieldValue("paga")}, Object.fromEntries(BOCCHE.map(k=>[k, pila(b.getInputTargetBlock(k))]))));
  const sp = T.filter(b=>b.type !== "regola").map(b=>{ const p = b.getRelativeToSurfaceXY(); return {x:Math.round(p.x), y:Math.round(p.y), L:pila(b)}; });
  const prima = JSON.stringify([ORA.regole, ORA.sparsi || []]); if (JSON.stringify([R, sp]) === prima) return; ORA.regole = R; ORA.sparsi = sp; SIM = null; segna(); }
function neiBlocchi(){ carico = true; B.Events.disable(); try { ws.clear(); (ORA.regole || []).forEach(r=>B.serialization.blocks.append(stRegola(r), ws)); (ORA.sparsi || []).forEach(p=>{ const q = stPila(p.L); if (q) { q.x = p.x; q.y = p.y; B.serialization.blocks.append(q, ws); } }); } finally { B.Events.enable(); carico = false; }
  ws.clearUndo(); ordina(); }
function ordina(){ if (!ws || ws.isDragging()) return; B.Events.disable(); try { let y = 16; ws.getTopBlocks(true).filter(b=>b.type === "regola").forEach(b=>{ const p = b.getRelativeToSurfaceXY(); if (Math.abs(p.x - 12) > .5 || Math.abs(p.y - y) > .5) b.moveBy(12 - p.x, y - p.y); y += b.getHeightWidth().height + 24; }); } finally { B.Events.enable(); } }

const FAM = [["Regola", "regola"], ["Quando", "cond"], ["Allora", "fless"], ["Compenso", "comp"], ["Tranne", "tranne"]];
const COL = {regola:"#2f3734", cond:"#2E6FB7", fless:"#6a4fb3", comp:"#1f7a4c", tranne:"#b0413a"};
function cassetta(){ return {kind:"categoryToolbox", contents:FAM.map(([n1, k])=>({kind:"category", name:n1, toolboxitemid:k, colour:COL[k], contents:k === "regola" ? [{kind:"block", type:"regola"}] : k === "cond" || k === "tranne" ? GRUPPI.flatMap(([n2, L])=>[{kind:"label", text:n2, "web-class":"crGr"}, ...L.map(t=>({kind:"block", type:"cond_" + t}))]) : Object.keys(TUTTI[k]).map(t=>({kind:"block", type:k + "_" + t}))}))}; }
function regolaDi(b){ const r = b && b.getRootBlock(); return r && r.type === "regola" ? r : null; }
function coda(r, bocca, b){ const i = r.getInput(bocca); let c = i.connection; while (c.targetBlock()) { const t = c.targetBlock(); if (t === b) return; if (!t.nextConnection) return; c = t.nextConnection; } c.connect(b.previousConnection); }
function aggancia(id){ const b = ws.getBlockById(id); if (!b || b.isDisposed() || b.getParent() || b.type === "regola" || ws.isDragging()) return;
  B.Events.setGroup(true); try { let r = ultimaReg && ws.getBlockById(ultimaReg); if (!r) r = ws.getTopBlocks(true).filter(q=>q.type === "regola").pop(); if (!r) { r = B.serialization.blocks.append(stRegola(REG({nome:"Regola 1"})), ws); }
    const fam = b.type.split("_")[0]; coda(r, fam === "fless" ? "allora" : fam === "comp" ? "compenso" : catSel === "tranne" ? "tranne" : "quando", b); ordina(); if (b.select) b.select(); vedi(b); } finally { B.Events.setGroup(false); } }
function vedi(b){ const m = ws.getMetrics(), p = b.getRelativeToSurfaceXY(), z = ws.scale, y = p.y*z, h = b.height*z; if (y < m.viewTop || y + h > m.viewTop + m.viewHeight) ws.scroll(ws.scrollX, -(y - m.viewHeight/2)); }
function monta(box){
  definisci();
  const css = getComputedStyle(document.documentElement), va = k => css.getPropertyValue(k).trim(), st = (c, t) => ({colourPrimary:c, colourSecondary:t || c, colourTertiary:"#0e1110"});
  const tema = B.Theme.defineTheme("ferro", {name:"ferro", base:B.Themes.Zelos, blockStyles:{regola:st(COL.regola, "#212725"), cond:st(COL.cond, "#265c98"), fless:st(COL.fless, "#574194"), comp:st(COL.comp, "#19633e")}, fontStyle:{family:"Jost, Futura, sans-serif", weight:"500", size:12.5},
    componentStyles:{workspaceBackgroundColour:va("--bg"), toolboxBackgroundColour:va("--s1"), toolboxForegroundColour:va("--ink"), flyoutBackgroundColour:va("--s1"), flyoutForegroundColour:va("--ink"), flyoutOpacity:1, scrollbarColour:va("--mut"), scrollbarOpacity:.5, insertionMarkerColour:"#ffffff", insertionMarkerOpacity:.35}});
  B.Scrollbar.scrollbarThickness = 6;
  ws = B.inject(box, {toolbox:cassetta(), renderer:"zelos", theme:tema, media:"crea/media/", sounds:false, trashcan:false, scrollbars:true, move:{scrollbars:true, drag:true, wheel:true}, zoom:{controls:false, wheel:false, pinch:true, startScale:innerWidth < 700 ? .78 : .9, minScale:.45, maxScale:1.6, scaleSpeed:1.15}, collapse:false, disable:false, comments:false});
  ws.addChangeListener(ev=>{ if (carico) return;
    if (ev.type === B.Events.TOOLBOX_ITEM_SELECT) { const v = FAM.find(q=>q[0] === ev.newItem); if (v) catSel = v[1]; return; }
    if (ev.type === B.Events.SELECTED) { const r = regolaDi(ev.newElementId && ws.getBlockById(ev.newElementId)); if (r) ultimaReg = r.id; return; }
    if (ev.type === B.Events.BLOCK_CREATE && ev.recordUndo) { const id = ev.blockId, q = ws.getBlockById(id); if (q && q.type === "regola") { ultimaReg = id; const u = ws.getTopBlocks(false).filter(z=>z.type === "regola"); if (q.getFieldValue("nome") === "Regola") q.setFieldValue("Regola " + u.length, "nome"); setTimeout(()=>{ ordina(); if (!ws.isDragging()) vedi(q); }, 0); } else { nuovo = id; setTimeout(()=>{ if (ws && !ws.isDragging()) aggancia(id); }, 0); } }
    if (ev.type === B.Events.BLOCK_DRAG && !ev.isStart && nuovo) { const id = nuovo; nuovo = ""; setTimeout(()=>{ if (ws) aggancia(id); }, 0); }
    if (ev.isUiEvent && ev.type !== B.Events.BLOCK_DRAG) return; if (ev.type === B.Events.BLOCK_DRAG && ev.isStart) return;
    clearTimeout(tSalva); tSalva = setTimeout(()=>{ tSalva = null; if (!ws || !ORA) return; if (ws.isDragging()) return; ordina(); daBlocchi(); }, 250); });
  neiBlocchi(); }
function smonta(){ if (!ws) return; if (ORA) { if (tSalva) { clearTimeout(tSalva); tSalva = null; } daBlocchi(); } B.hideChaff && B.hideChaff(); ws.dispose(); ws = null; }

const senzaCifre = t => t.replace(/[\d.,:'°ª()→]+/g, "").replace(/\bh\b/g, "").replace(/\s+/g, " ").trim();
function prepara(mesi){
  const primo = mesi[0] + "-01", [y, m] = mesi[mesi.length - 1].split("-").map(Number), ult = A.kDi(new Date(y, m, 0));
  const BL = A.blocchiCtl(A.kPiu(primo, -21), A.kPiu(ult, 21)), T = BL.filter(b=>!b.ass), IV = A.intervalli(BL), I0 = A.IMP(), cTr = new Map(), cSo = new Map();
  const dentro = b => mesi.includes(A.dataDi(b.k).slice(0, 7));
  const modi = (mods, rsP) => { const I = A.clona(I0); if (!I.giorni) return I; for (const [k, v] of Object.entries(mods)) if (LIM[k].scrivi) LIM[k].scrivi(I, v); if (rsP && Object.keys(rsP).length) I.rsP = rsP; return I; };
  const tra = (mods, rsP) => { const g1 = {}; for (const k of Object.keys(mods)) if (!LIM[k].eq) g1[k] = mods[k]; const c = JSON.stringify([g1, rsP]); let r = cTr.get(c);
    if (!r) { r = new Map(); A.conImp(modi(g1, rsP), ()=>A.controlli(BL)).forEach(v=>{ (r.get(v.k) || r.set(v.k, []).get(v.k)).push(v); }); cTr.set(c, r); } return r; };
  const solo = (k, mods) => { const g1 = {}; for (const q of Object.keys(mods)) if (LIM[q].eq) g1[q] = mods[q]; const c = k + JSON.stringify(g1); let r = cSo.get(c); if (!r) { r = A.conImp(modi(g1), ()=>A.irrTurno(k)).V; cSo.set(c, r); } return r; };
  const irr = (k, mods, rsP) => solo(k, mods).concat(tra(mods, rsP).get(k) || []);
  const inizio = [mesi[0].slice(0, 4) + "-01-01", A.kPiu(primo, -21)].sort()[0]; let U = null; const somme = {};
  const lun = k => { const d = A.d0Di(k); return A.kPiu(A.dataDi(k), -((d.getDay() + 6)%7)); };
  const tutti = () => { if (U) return U; const L = A.blocchiCtl(inizio, A.kPiu(ult, 21)), IU = new Map(A.intervalli(L).map(z=>[z.B.k + (z.rs ? "s" : z.rfr ? "f" : "g"), 1])); let giro = 0, pr = null, fila = 0, ass = false; U = [];
    L.forEach(b=>{ if (b.ass) { ass = true; return; } const stacco = !pr || ass || b.ini - pr.b.fin > 168*H || IU.has(b.k + "s"), rfr = IU.has(b.k + "f"), notte = A.notturno(b); if (stacco) giro++; fila = notte ? !stacco && !rfr && pr.notte ? fila + 1 : 1 : 0;
      const g1 = A.dataDi(b.k); pr = {k:b.k, b, notte, fila, per:{sett:lun(b.k), mese:g1.slice(0, 7), anno:g1.slice(0, 4), rs:String(giro)}}; U.push(pr); ass = false; }); return U; };
  const conta = (k, che, p) => { const c1 = che + "|" + p; let w = somme[c1]; if (!w) { w = somme[c1] = new Map(); const q = {}; tutti().forEach(u=>{ if (che === "fila") { w.set(u.k, u.fila); return; } const z = u.per[p]; q[z] = (q[z] || 0) + (che === "turni" ? 1 : che === "notti" ? u.notte ? 1 : 0 : oreDi(leggero(u), che)); w.set(u.k, q[z]); }); } return w.get(k) || 0; };
  const leggero = u => { if (!u.o) { const Tn = turnoDi(u.k); u.o = {dur:(u.b.fin - u.b.ini)/A.M, cond:A.condottaDi(u.k), x:Tn ? A.calcInd(Tn, false) : null}; } return u.o; };
  const turnoDi = k => { const {s: sv, p} = A.giornoDati(k); if (sv && sv.seq && sv.seq.length) return sv; return p && p.attivita ? Object.assign({}, sv || A.vuoto(k), {data:k, seq:p.attivita.map(A.daProg)}) : null; };
  const rsPrima = new Set(IV.filter(z=>z.rs).map(z=>z.B.k)), rsDopo = new Set(IV.filter(z=>z.rs).map(z=>z.A.k)), ore = (p, q) => { const z = p && q ? (q.ini - p.fin)/H : null; return z != null && z >= 0 && z <= 168 ? z : null; };
  const ctx = T.map((b, i)=>{ const {s: sv, p} = A.giornoDati(b.k), Tn = turnoDi(b.k);
    const notte = A.notturno(b), me = A.dataDi(b.k).slice(0, 7);
    const l1 = A.rfrDi(b.k); return {k:b.k, b, me, T:Tn, dentro:dentro(b), notte, conta:(che, p1)=>conta(b.k, che, p1), rsD:rsPrima.has(b.k), rsP:rsDopo.has(b.k), g0:A.d0Di(b.k), dur:(b.fin - b.ini)/A.M, gap:ore(T[i-1], b), gapD:ore(b, T[i+1]), mec:A.equip((sv && sv.mec) || (p && p.mec)).nome, cond:A.condottaDi(b.k), att:Tn ? Tn.seq : [], fs:Tn ? A.fsDi(Tn) : "", rfrP:!!l1 && l1[0] === b.k, rfrD:!!l1 && l1[1] === b.k, x:Tn ? A.calcInd(Tn, false) : null}; });
  return {mesi, ctx, IV, irr}; }
function totMese(L){ const INDS = A.INDS(), v = Object.fromEntries(A.VOCI.map(([k])=>[k, 0])), ar = {}; let nm = 0;
  L.forEach(c=>{ if (!c.x) return; for (const k of Object.keys(v)) if (k !== "notturno" && k !== "assenza") v[k] += c.x.v[k]; nm += c.x.notM; if (c.x.arRate) ar[c.x.arRate] = (ar[c.x.arRate] || 0) + c.x.arM; });
  v.notturno = A.oreArr(nm)*INDS.notturno; v.assenza = Object.entries(ar).reduce((t, [q, w])=>t + A.oreArr(w)*q, 0); return Object.values(v).reduce((p, q)=>p + A.r2(q), 0); }
function simula(acc, mesi){
  const P = prepara(mesi), I0 = A.IMP(), P0 = A.INDS(), oraP = P0.divOra ? P0.retribMensile/P0.divOra : 0;
  const R = (acc.regole || []).map(r=>{ const F = (r.allora || []).map(a=>{ const d = QUALE(a.t); return d && d.k ? {k:d.k(a), v:d.fisso || +a.v} : null; }).filter(Boolean), mx = (r.allora || []).filter(a=>a.t === "fless_volte").map(a=>+a.v), tetto = (r.compenso || []).filter(a=>a.t === "comp_pmax").map(a=>+a.v);
    return {r, F, max:mx.length ? Math.min(...mx) : Infinity, tetto:tetto.length ? Math.min(...tetto) : Infinity, usi:{}, volte:0, euro:0, eM:{}, riposo:0, righe:[]}; });
  const vale = (q, c) => (q.r.quando || []).every(a=>vera(a, c)) && !(q.r.tranne || []).some(a=>vera(a, c));
  const libera = (q, c) => (q.usi[c.me] || 0) < q.max, rsP = {}, usoRs = new Map();
  P.ctx.forEach(c=>{ const iv = P.IV.find(z=>z.B.k === c.k && !z.rs && !z.rfr); if (!iv) return;
    const L = []; R.forEach(q=>q.F.forEach(f=>{ if (f.k === "rsOre" && f.v < I0.rsOre && iv.ore >= f.v - 1e-6 && vale(q, c)) L.push([q, f.v]); })); if (!L.length) return;
    usoRs.set(c.k, {L, ore:iv.ore}); });
  const righe = [];
  P.ctx.forEach(c=>{ c.V0 = P.irr(c.k, {}, {});
    const att = R.filter(q=>vale(q, c)), poss = att.filter(q=>libera(q, c)), mods = {}, chi = {};
    poss.forEach(q=>q.F.forEach(f=>{ const L = LIM[f.k]; if (L.rs) return; const b = L.leggi(I0, c); if (!b || (L.giu ? f.v >= b : f.v <= b)) return; (chi[f.k] = chi[f.k] || []).push([q, f.v]); mods[f.k] = mods[f.k] == null ? f.v : L.giu ? Math.min(mods[f.k], f.v) : Math.max(mods[f.k], f.v); }));
    const usati = new Map(), segn = (q, k, ore) => { const u = usati.get(q) || usati.set(q, {k:[], ore:0}).get(q); u.k.push(k); u.ore += ore; };
    const rsQ = usoRs.get(c.k); if (rsQ) { const L = rsQ.L.filter(([q])=>libera(q, c)); if (L.length) { const v = Math.max(...L.map(z=>z[1])); rsP[c.k] = v; L.filter(z=>z[1] === v).forEach(([q])=>segn(q, "rsOre", I0.rsOre - rsQ.ore)); } }
    const firma = V => V.map(v=>senzaCifre(v.t)).sort().join("|"), V1 = P.irr(c.k, mods, rsP), f1 = firma(V1);
    for (const k of Object.keys(mods)) { const senza = Object.assign({}, mods); delete senza[k]; const Vs = P.irr(c.k, senza, rsP); if (firma(Vs) === f1 || Vs.length <= V1.length) continue;
      const L = LIM[k], vv = [...new Set(chi[k].map(z=>z[1]))].sort((p, q)=>L.giu ? q - p : p - q), basta = v => firma(P.irr(c.k, Object.assign({}, mods, {[k]:v}), rsP)) === f1, v = vv.find(basta), b = L.leggi(I0, c); let ore = 0;
      if (L.h) { let lo = 0, hi = Math.round(Math.abs(b - v)*60); while (lo < hi) { const me = Math.floor((lo + hi)/2); if (basta(L.giu ? b - me/60 : b + me/60)) hi = me; else lo = me + 1; } ore = lo/60; }
      chi[k].filter(z=>z[1] === v).forEach(([q])=>segn(q, k, ore)); }
    c.V1 = V1; if (!c.dentro) { usati.forEach((u, q)=>{ q.usi[c.me] = (q.usi[c.me] || 0) + 1; }); return; }
    const riga = {c, note:[], euro:0, riposo:0};
    att.forEach(q=>{ const u = usati.get(q), der = q.F.length > 0, sempre = q.r.paga === "vale" || !der; if (!u && !(sempre && libera(q, c))) return;
      q.usi[c.me] = (q.usi[c.me] || 0) + 1; q.volte++; let e = 0;
      (q.r.compenso || []).forEach(a=>{ const min = z => z === "der" ? (u ? u.ore*60 : 0) : oreDi(c, z); let p = 0;
        if (a.t === "comp_pturno") p = +a.v; else if (a.t === "comp_pora") p = +a.v*min(a.q)/60; else if (a.t === "comp_pperc") p = oraP*(+a.v)/100*min(a.q)/60;
        else if (a.t === "comp_pvoce") p = c.x ? (a.k === "tutte" ? c.x.tot : c.x.v[a.k] || 0)*(+a.v)/100 : 0;
        else if (a.t === "comp_pdive") { if (c.x) { const n1 = Object.assign({}, P0, {[a.k]:+a.v}), z = A.conInds(n1, ()=>A.calcInd(c.T, false)); p = z ? z.tot - c.x.tot : 0; } }
        else if (a.t === "comp_pmese") p = q.usi[c.me] === 1 ? +a.v : 0;
        else if (a.t === "comp_priposo") { riga.riposo += +a.v; q.riposo += +a.v; }
        e += p; });
      e = A.r2(e); const gia = q.eM[c.me] || 0; if (gia + e > q.tetto) e = A.r2(Math.max(0, q.tetto - gia)); q.eM[c.me] = gia + e; q.euro += e; riga.euro += e;
      riga.note.push(q.r.nome + (u ? ": " + [...new Set(u.k)].map(k=>NOMI[k]).join(", ") + (u.ore > .008 ? " (" + A.mins(u.ore*60) + ")" : "") : "")); });
    if (riga.note.length) righe.push(riga); });
  const D = P.ctx.filter(c=>c.dentro), mes = mesi.map(me=>{ const L = D.filter(c=>c.me === me), oggi = totMese(L), piu1 = R.reduce((t, q)=>t + (q.eM[me] || 0), 0); return {me, n:L.length, oggi, piu:piu1, irr0:L.filter(c=>c.V0.length).length, irr1:L.filter(c=>c.V1.length).length}; });
  const so = k => mes.reduce((t, z)=>t + z[k], 0);
  return {mesi, mes, n:so("n"), oggi:so("oggi"), piu:so("piu"), irr0:so("irr0"), irr1:so("irr1"), R, righe, resta:D.filter(c=>c.V1.length)}; }

const nomeMese = me => { const [y, m] = me.split("-").map(Number); return maiuscola(A.MESI[m-1]) + " " + y; };
function mesiConTurni(){ const v = new Set(); for (let i = 0; i < localStorage.length; i++) { const m = /^turno\.(v2|prog)\.(\d{4}-\d\d)-\d\d(~2)?$/.exec(localStorage.key(i)); if (m && !v.has(m[2])) { const g1 = A.giornoInfo(localStorage.key(i).replace(/^turno\.(v2|prog)\./, "")); if (g1 && !g1.assenza) v.add(m[2]); } } return [...v].sort(); }
const voltaTesto = q => q.volte === 1 ? "1 volta" : q.volte + " volte";
const giorno = k => { const d = A.d0Di(k); return A.GIORNI[d.getDay()].slice(0, 3) + " " + d.getDate() + " " + A.MESI[d.getMonth()].slice(0, 3); };

function testoAccordo(){ return (ORA.nome || "Accordo").toUpperCase() + "\n" + (ORA.regole || []).map((r, i)=>"\n" + (i + 1) + ". " + r.nome + "\n" + inParole(r).map(([k, t])=>k + ": " + t + ".").join("\n") + "\n").join(""); }
function testoSim(Q){ const pe = Q.mesi.length > 1 ? "da " + nomeMese(Q.mesi[0]) + " a " + nomeMese(Q.mesi[Q.mesi.length - 1]) : nomeMese(Q.mesi[0]);
  return "\nSIMULAZIONE, " + pe + "\n" + Q.n + " turni\nIndennità oggi: " + euro(Q.oggi) + "\nCon l'accordo: " + euro(Q.oggi + Q.piu) + " (" + piu(Q.piu) + ")\nTurni fuori regola: " + Q.irr0 + " oggi, " + Q.irr1 + " con l'accordo\n" + Q.R.map(q=>"- " + q.r.nome + ": " + voltaTesto(q) + ", " + piu(q.euro) + (q.riposo ? ", " + num(q.riposo) + " ore di riposo in più" : "")).join("\n") + "\n"; }

function disElenco(V){
  V.textContent = ""; elStato = null; const L = vivi();
  if (!L.length) V.append(el("p", "crV", "Nessun accordo. Creane uno: lo scrivi con i blocchi e vedi cosa cambia sui tuoi turni."));
  L.forEach(a=>{ const c = el("div", "crC"), t = el("div", "crCT"), n1 = (a.regole || []).length; t.append(el("h2", "", a.nome), el("p", "", n1 + (n1 === 1 ? " regola" : " regole") + " · modificato il " + new Date(a.aggiornato).toLocaleDateString("it-IT")));
    const b = el("div", "crB"); b.append(bott("Apri", ()=>apri(a)), bott("Copia", ()=>{ const q = A.clona(a); q.id = A.FD_id("a"); q.nome = (a.nome + " (copia)").slice(0, 60); q.creato = q.aggiornato = adesso(); (q.regole || []).forEach(r=>{ r.id = A.FD_id("g"); }); DB.accordi.push(q); scrivi(); disegna(true); }),
      bott("Elimina", z=>{ if (!A.doppio(z, "Tocca ancora")) return; const i = DB.accordi.indexOf(a), t1 = adesso(); DB.accordi[i] = {id:a.id, eliminato:t1, aggiornato:t1}; scrivi(); disegna(true); }));
    c.append(t, b); V.append(c); });
  const n0 = bott("Nuovo accordo", ()=>scegliNuovo(V), "go crN"); V.append(n0); }
function scegliNuovo(V){ const d = el("div", "espL crS"); const v = V.querySelector(".crS"); if (v) { v.remove(); return; }
  ESEMPI.forEach(([t, st, f])=>{ const b = bott("", ()=>{ const t1 = adesso(), u = vivi().length + 1, a = {id:A.FD_id("a"), nome:t === "Vuoto" ? "Accordo " + u : t.replace("Esempio: ", "").replace(/^./, z=>z.toUpperCase()), creato:t1, aggiornato:t1, regole:f(), sparsi:[]}; DB.accordi.push(a); scrivi(); apri(a); }, ""); b.append(t, el("small", "", st)); d.append(b); });
  V.append(d); d.scrollIntoView({block:"nearest"}); }
function apri(a){ ORA = a; vista = "blocchi"; SIM = null; ultimaReg = null; disegna(true); window.scrollTo(0, 0); }
function chiudi(){ smonta(); ORA = null; disegna(true); }

const SCH = [["blocchi", "Blocchi"], ["parole", "In parole"], ["prova", "Simulazione"]];
function disEditor(V){
  smonta(); V.textContent = "";
  const T = el("div", "crT"), bk = bott("", chiudi, "sm crBk"), nm = bott(ORA.nome, ()=>chiedi("Nome dell'accordo", "", ORA.nome, {q:"testo"}, v=>{ ORA.nome = v; segna(); nm.textContent = v; }), "crNome"); bk.setAttribute("aria-label", "Tutti gli accordi"); bk.append(A.icona("sx")); T.append(bk, nm);
  const S = el("div", "crSch"); S.setAttribute("role", "tablist"); SCH.forEach(([k, t])=>{ const b = bott(t, ()=>{ if (vista === k) return; salvaOra(); smonta(); vista = k; disegna(true); }); b.setAttribute("role", "tab"); b.setAttribute("aria-selected", vista === k); if (vista === k) b.classList.add("on"); S.append(b); });
  elStato = el("p", "crSt"); elStato.setAttribute("role", "status"); elStato.hidden = true; V.append(T, S, elStato);
  if (vista === "blocchi") { const W = el("div", "crW"), box = el("div", "crWs"), Z = el("div", "crZ"); W.append(box, Z);
    const ic = (n1, t, f) => { const b = bott("", f, ""); b.setAttribute("aria-label", t); b.title = t; if (n1.length > 6) b.innerHTML = n1; else b.append(A.icona(n1)); return b; };
    const FR = d => '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
    T.append(ic(FR("M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"), "Annulla", ()=>ws.undo(false)), ic(FR("m15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3"), "Ripeti", ()=>ws.undo(true))); Z.append(ic("piu", "Ingrandisci", ()=>ws.zoomCenter(1)), ic("meno", "Riduci", ()=>ws.zoomCenter(-1)));
    V.append(W); misura(); monta(box); setTimeout(()=>{ if (ws) { misura(); B.svgResize(ws); ordina(); } }, 60); }
  else if (vista === "parole") disParole(V); else disProva(V); }
function misura(){ const W = document.querySelector(".crW"); if (!W) return; const nav = document.querySelector("nav.tabs"), top = W.getBoundingClientRect().top + scrollY, h = innerHeight - (nav ? nav.offsetHeight : 62) - top - 8; W.style.height = Math.max(280, h) + "px"; }
function disParole(V){ const R = ORA.regole || []; if (!R.length) V.append(el("p", "crV", "Nessuna regola: aggiungine una nei Blocchi."));
  R.forEach((r, i)=>{ const c = el("div", "crC"); c.append(el("h2", "", (i + 1) + ". " + r.nome)); const d = el("dl", "crP"); inParole(r).forEach(([k, t])=>{ d.append(el("dt", "", k), el("dd", "", maiuscola(t) + ".")); }); c.append(d); avvisi(r).forEach(t=>c.append(el("p", "crA", t))); V.append(c); });
  if ((ORA.sparsi || []).length) V.append(el("p", "crA", "Ci sono blocchi non agganciati a una regola: non contano."));
  if (R.length) V.append(copia("Copia il testo", ()=>testoAccordo())); }
function copia(t, f){ const b = bott(t, async ()=>{ const ok = await A.copiaTesto(f(), document.body); b.textContent = ok ? "Copiato" : "Copia non riuscita"; setTimeout(()=>{ b.textContent = t; }, 2500); }, "crN"); return b; }
let per = null;
function disProva(V){
  const M1 = mesiConTurni(); if (!M1.length) { V.append(el("p", "crV", "Non ci sono turni su cui provare: inseriscili nel Mese o importali dalle impostazioni.")); return; }
  const cor = A.oggi().slice(0, 7), dm = M1.includes(cor) ? cor : M1[M1.length - 1]; if (!per || !M1.includes(per[0]) || !M1.includes(per[1])) per = [dm, dm];
  const F = el("div", "crF"); ["Dal mese", "Al mese"].forEach((t, i)=>{ const l = el("label", "", t), q = el("select"); M1.forEach(m=>{ const z = el("option", "", nomeMese(m)); z.value = m; q.append(z); }); q.value = per[i]; q.addEventListener("change", ()=>{ per[i] = q.value; if (per[0] > per[1]) per[1 - i] = q.value; SIM = null; disegna(true); }); l.append(q); F.append(l); }); V.append(F);
  if (!(ORA.regole || []).length) { V.append(el("p", "crV", "Nessuna regola: aggiungine una nei Blocchi.")); return; }
  const mesi = M1.filter(m=>m >= per[0] && m <= per[1]); let Q; try { Q = simula(ORA, mesi); } catch(e) { console.error(e); V.append(el("p", "crA", "Calcolo non riuscito: controlla gli orari dei turni di questo periodo.")); return; }
  const c = el("div", "crC"), H1 = el("div", "crH"); const v = (t, x1, cl) => { const d = el("div", cl || ""); d.append(el("small", "", t), el("b", "", x1)); return d; };
  H1.append(v("Indennità oggi", euro(Q.oggi)), v("Con l'accordo", euro(Q.oggi + Q.piu)), v("Differenza", piu(Q.piu), Q.piu > .004 ? "su" : ""), v("Turni fuori regola", Q.irr0 + " → " + Q.irr1)); c.append(H1, el("p", "crM", Q.n + (Q.n === 1 ? " turno" : " turni") + ": orari effettivi se il turno è concluso, altrimenti programmati.")); V.append(c);
  if (Q.mes.length > 1) { const t = el("table", "crTb"), r0 = el("tr"); ["Mese", "Oggi", "In più", "Fuori regola"].forEach(z=>r0.append(el("th", "", z))); t.append(r0); Q.mes.forEach(m=>{ const r = el("tr"); r.append(el("td", "", nomeMese(m.me)), el("td", "", euro(m.oggi)), el("td", "", piu(m.piu)), el("td", "", m.irr0 + " → " + m.irr1)); t.append(r); }); const w = el("div", "crC"); w.append(t); V.append(el("h3", "yH", "Mese per mese"), w); }
  V.append(el("h3", "yH", "Regole")); Q.R.forEach(q=>{ const w = el("div", "crC crR"); const d = el("div"); d.append(el("h2", "", q.r.nome), el("p", "", (q.volte ? "Applicata " + voltaTesto(q) : "Mai applicata in questo periodo") + (q.riposo ? " · " + num(q.riposo) + " ore di riposo in più" : ""))); w.append(d, el("b", "", piu(q.euro))); avvisi(q.r).forEach(t=>w.append(el("p", "crA", t))); V.append(w); });
  if (Q.righe.length) { V.append(el("h3", "yH", "Turni interessati")); const w = el("div", "crC crL"); Q.righe.forEach(r=>{ const d = el("div"), s1 = el("div"); s1.append(el("b", "", giorno(r.c.k) + ", " + A.hm(r.c.b.ini) + "-" + A.hm(r.c.b.fin)), ...r.note.map(t=>el("small", "", t))); d.append(s1, el("span", "", r.euro ? piu(r.euro) : r.riposo ? "+" + num(r.riposo) + " h" : euro(0))); w.append(d); }); V.append(w); }
  if (Q.resta.length) { V.append(el("h3", "yH", "Restano fuori regola")); const w = el("div", "crC crL"); Q.resta.forEach(z=>{ const d = el("div"), s1 = el("div"); s1.append(el("b", "", giorno(z.k)), ...z.V1.map(q=>el("small", "", q.t))); d.append(s1); w.append(d); }); V.append(w); }
  V.append(copia("Copia accordo e simulazione", ()=>testoAccordo() + testoSim(Q))); }

let firmaV = "";
function disegna(forza){ const V = A.V, f = (ORA ? ORA.id : "") + "|" + vista; if (!forza && firmaV === f && V.childElementCount) { if (ws && V.dataset.via) { delete V.dataset.via; misura(); B.svgResize(ws); } return; }
  firmaV = f; delete V.dataset.via; if (ORA) disEditor(V); else disElenco(V); }
window.frCrea = {pronta:false, avvia(a){ A = a; DB = leggiTutto(); this.pronta = true;
    window.addEventListener("hashchange", ()=>{ if (location.hash !== "#crea") { salvaOra(); if (ws && B.hideChaff) B.hideChaff(); A.V.dataset.via = "1"; } });
    window.addEventListener("pagehide", salvaOra); document.addEventListener("visibilitychange", ()=>{ if (document.hidden) salvaOra(); });
    window.addEventListener("resize", ()=>{ if (ws && location.hash === "#crea") { misura(); B.svgResize(ws); } }); },
  disegna, indietro(){ if (ORA) { chiudi(); return true; } location.replace(location.pathname + location.search + "#mese"); return true; },
  prova(id){ const a = vivi().find(q=>q.id === id); if (!a) return disegna(); salvaOra(); smonta(); ORA = a; vista = "prova"; SIM = null; disegna(true); window.scrollTo(0, 0); }, _simula:(a, m)=>simula(a, m), _ws:()=>ws};
})();
