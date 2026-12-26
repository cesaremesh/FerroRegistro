let S = null, PRG = null, db = null, sel = 0, version = 0;
const KEY = d => "turno.v2." + d, KEYP = d => "turno.prog." + d;
// (14/12, Cesare) più turni nello stesso giorno: il 1° turno ha come chiave la data (come sempre, i dati vecchi non cambiano), il 2° la data + "~2".
// dataDi = la data del giorno, nTurno = 1 o 2. Le chiavi "~2" vanno in archivio, Esporta e Importa come le altre.
const dataDi = id => String(id||"").slice(0,10), nTurno = id => /~2$/.test(id||"") ? 2 : 1, id2 = d => dataDi(d) + "~2";
// (10/12) archivio sul telefono, stessa interfaccia del database dell'artifact: fuori dall'anteprima web (PWA) è l'unico archivio
const LOCALE = { locale:true, collection: c => ({ doc: d => { const k = (c==="servizi" ? KEY : KEYP)(d); return {
  get: () => { let v = null; try { v = JSON.parse(localStorage.getItem(k)||"null"); } catch(e) {} return Promise.resolve({exists: v!=null, data: () => v}); },
  set: v => { if (c === "turni") { dbSicuro(()=>dbProg(d, v, true)); localStorage.setItem(k, JSON.stringify(v)); dbSicuro(()=>dbEliminati([], [["programmato", d]])); } else { if (v && !v.fuso) v.fuso = DB_FUSO; localStorage.setItem(k, JSON.stringify(v)); } return Promise.resolve(); } }; } }) };
const IN_ART = !!(window.claude && claude.use); // anteprima web con archivio esterno
// una attività: {u, tipo, treno, loco, da, a, p_ini, p_fine, dur, inizio, fine, fermo, fermoDa, eventi, note, stato: prog|corso|fatta}
const daProg = (q) => ({u:uid(), tipo:tipoN(q.tipo), treno:q.treno||"", loco:"", da:q.da||"", a:q.a||"", ...(Array.isArray(q.via) && q.via.length ? {via:q.via.slice()} : {}), ...(q.lin ? {lin:q.lin} : {}), ...(q.manRif ? {manRif:q.manRif} : {}), ...(q.daRif ? {daRif:q.daRif} : {}), ...(q.aRif ? {aRif:q.aRif} : {}), ...(q.std ? {std:q.std} : {}), ...(q.cop ? {cop:q.cop} : {}), ...(q.ctl ? {ctl:q.ctl} : {}), p_ini:q.inizio||null, p_fine:q.fine||null, dur:q.durata||durDef(q.tipo), inizio:null, fine:null, fermo:0, fermoDa:null, eventi:[], note:q.nome && q.nome!==q.tipo ? q.nome : "", stato:"prog"});
const vuoto = d => ({id:d, data:d, fuso:DB_FUSO, seq:[], chiuso:false}); // fuso (25/12): vale per gli orari senza Z, come quelli presi dal programmato

const fineProg = a => D(a.p_fine) || (D(a.p_ini) && a.dur ? new Date(D(a.p_ini).getTime() + a.dur*60000) : null);
function stima(c, now, conGps){ /* conGps solo dove si MOSTRA un orario previsto (vista Turno e Mappa turno): mai in dati salvati, messaggi o file, e mai la posizione sulla mappa */
  if (!c || !c.inizio) return null;
  if (c.fine) return {pct:100, rem:0, el:(D(c.fine)-D(c.inizio))/60000, eta:D(c.fine)};
  let dur = +c.dur || 0, vel = null; const ferm = (c.fermo||0) + (c.fermoDa ? (now - D(c.fermoDa))/60000 : 0);
  try { if (["treno","scorta","vettura"].includes(gruppo(c.tipo)) && c.da && c.a) { vel = mpVelStorico(c); if (vel) dur = Math.max(1, Math.round(vel.min)); } } catch(e) { vel = null; } // (19/12) media reale
  try { const tl = mpTempoLinee(c); if (tl) { dur = tl.min; vel = tl.vel; } } catch(e) {} // (20/12, Cesare) con i tempi medi delle linee preferite, dopo 5 viaggi
  const el = (now - D(c.inizio))/60000;
  let rem = dur ? Math.max(0, dur - (el - ferm)) : null;
  const last = (c.eventi||[]).filter(e=>e.tipo==="pos").slice(-1)[0];
  if (last) rem = Math.max(0, last.rem - ((now - D(last.ora))/60000 - (ferm - (last.fermo||0))));
  let gps = null; if (conGps) try { gps = pvResto(c, now, el, ferm); if (gps) { rem = gps.rem; dur = Math.max(1, el - ferm + rem); } } catch(e) { gps = null; } // (25/12) previsioni col GPS
  const pct = dur ? Math.min(99, Math.max(0, Math.round(100*(1 - rem/dur)))) : 0;
  return {pct, rem, el, eta: rem!=null ? new Date(now.getTime()+rem*60000) : null, vel, gps};
}
const inCorso = () => S.seq.findIndex(a=>a.stato==="corso");
// regola: una sola attività in corso. Se i dati ne hanno di più, resta in corso l'ultima avviata; le altre finiscono quando inizia la successiva
// orari di aggancio per una nuova attività: inizio = fine della precedente, oppure fine = inizio della successiva
const iniDi = a => D(a.inizio) || D(a.p_ini);
function fineDi(a){
  if (a.stato==="fatta" && a.fine) return D(a.fine);
  if (a.stato==="corso") { const s = stima(a, new Date()); if (s && s.eta) return s.eta; }
  const i = iniDi(a); return i && a.dur ? new Date(i.getTime() + a.dur*60000) : D(a.p_fine);
}
// (15/12, Cesare) località di un'attività aggiunta o fuori programma: "da" = "a" dell'attività precedente (se è vuota, la prima località scritta andando indietro).
// "a" = stessa località per le attività da fermo; vuota per quelle che si spostano (treno, scorta, auto, vettura): la si scrive quando si sa.
const siMuove = t => ["treno","scorta","auto","vettura"].includes(gruppo(t));
function luogoDopo(vicina){ const k = S && S.seq ? S.seq.indexOf(vicina) : -1;
  if (k < 0) return vicina ? (vicina.a || vicina.da || "") : "";
  for (let i = k; i >= 0; i--) { const x = S.seq[i], l = x.a || x.da; if (l) return l; } return ""; }
// (22/12, Cesare) l'origine di un'attività è sempre il punto dove è finita la precedente. Se quel punto cambia, lo seguono le attività dopo che partivano da lì
// (quelle da fermo lo passano alla successiva); chi ha un'origine diversa, scritta a mano, resta com'è.
const rifPunto = n => { try { const p = (mpImp().poi || []).find(p=>p.nome === n); return p ? {id:p.id, lat:p.lat, lon:p.lon} : null; } catch(e) { return null; } };
const mettiLuogo = (a, campo, n) => { a[campo] = n; const g = rifPunto(n), k = campo + "Rif"; if (g) a[k] = g; else delete a[k]; };
function propagaLuogo(k, vecchio){ const n = S.seq[k] ? luogoDopo(S.seq[k]) : ""; if (!n || n === vecchio) return;
  for (let j = k + 1; j < S.seq.length; j++) { const b = S.seq[j]; if (b.stato === "fatta" || (b.da && b.da !== vecchio)) return;
    mettiLuogo(b, "da", n); delete b.via; delete b.lin; delete b.aria; delete b.manRif; if (!siMuove(b.tipo) && (!b.a || b.a === vecchio)) mettiLuogo(b, "a", n);
    if (b.a !== n) return; } }
// (20/12, Cesare) di base la prima attività del turno parte dalla base operativa (Impostazioni › Linee o benvenuto)
function baseOp(){ try { return mpImp().base || ""; } catch(e) { return ""; } }
function nuova(tipo, vicina, dove){ // dove: "dopo" (si aggancia alla fine di vicina) o "prima" (finisce all'inizio di vicina)
  const dur = durDef(tipo), luogo = (vicina ? (dove==="dopo" ? luogoDopo(vicina) : (vicina.da||vicina.a||"")) : "") || baseOp(), arr = siMuove(tipo) && dove==="dopo" ? "" : luogo, rif = rifPunto(luogo);
  let ini = null;
  if (vicina && dove==="dopo") { const f = fineDi(vicina); ini = f ? new Date(f.getTime() + 60000) : null; } // il minuto dopo la fine
  if (vicina && dove==="prima") { const t = iniDi(vicina); ini = t && dur ? new Date(t.getTime() - (dur+1)*60000) : null; } // finisce il minuto prima
  return {u:uid(), tipo, treno:"", loco:"", da:luogo, a:arr, ...(rif ? {daRif:rif, ...(arr ? {aRif:{...rif}} : {})} : {}), p_ini: ini ? ini.toISOString() : null, p_fine: ini && dur ? new Date(ini.getTime()+dur*60000).toISOString() : null, dur, inizio:null, fine:null, fermo:0, fermoDa:null, eventi:[], note:"aggiunta", stato:"prog"};
}
// dopo uno spostamento: nel tratto toccato [lo,hi] le attività programmate si rimettono in fila
// (la prima parte dall'orario del primo posto del tratto, ognuna inizia il minuto dopo la fine della precedente); fuori dal tratto nulla cambia
function ricalcola(lo, hi, t0){
  for (let k = lo; k <= hi && k < S.seq.length; k++) {
    const a = S.seq[k]; if (a.stato !== "prog") continue;
    let ini = null;
    if (k === lo) ini = t0 || iniDi(a);
    else { const f = fineDi(S.seq[k-1]); ini = f ? new Date(f.getTime() + 60000) : null; }
    if (!ini) continue;
    a.p_ini = ini.toISOString(); if (a.dur) a.p_fine = new Date(ini.getTime() + a.dur*60000).toISOString();
  }
}
function sposta(da, a){ // sposta l'attività dalla posizione da alla posizione a e ricalcola gli orari del tratto
  if (da === a) return false;
  const lo = Math.min(da, a), hi = Math.max(da, a), t0 = iniDi(S.seq[lo]);
  const [x] = S.seq.splice(da, 1); S.seq.splice(a, 0, x);
  ricalcola(lo, hi, t0); return true;
}
const vecchiTipi = () => { let n = false; (S.seq||[]).forEach(a=>{ if (/^Condotta (MEC\d|CH)$/.test(a.tipo)) { a.tipo = "Treno"; n = true; } else if (a.tipo==="Condotta auto" || a.tipo==="Guida veicolo aziendale") { a.tipo = "Guida auto"; n = true; } else if (ALIAS_TIPI[a.tipo]) { a.tipo = ALIAS_TIPI[a.tipo]; n = true; } }); return n; };
function unaSola(){
  vecchiTipi();
  const c = S.seq.filter(a=>a.stato==="corso"); if (c.length < 2) return false;
  c.sort((x,y)=>D(x.inizio)-D(y.inizio));
  c.slice(0,-1).forEach(a=>{ const nx = c[c.indexOf(a)+1]; if (a.fermoDa) { a.fermo += Math.max(0,(D(nx.inizio)-D(a.fermoDa))/60000); a.fermoDa = null; } a.fine = nx.inizio; a.stato = "fatta"; });
  return true;
}
const concluso = () => !!S.chiuso || (S.seq.length > 0 && S.seq.every(a=>a.stato==="fatta")); // (13/12) turno finito: colori pieni
const prossima = () => { const c = inCorso(); return c>=0 ? c : S.seq.findIndex(a=>a.stato==="prog"); };
function finePrevista(now, conGps){
  if (conGps) { const p = pvPiano(now); if (p) return p.fine; }
  let t = null;
  S.seq.forEach(a=>{
    if (a.stato==="fatta") t = D(a.fine);
    else if (a.stato==="corso") { const s = stima(a, now); t = s && s.eta ? s.eta : now; }
    else { const p = D(a.p_ini); let s = t || p || now; if (p && p > s) s = p; t = new Date(s.getTime() + (+a.dur||0)*60000); }
  });
  return t;
}

// (12/12, Cesare) TURNO ORIGINARIO = riferimento per straordinario e limiti.
// Campi "Inizio/Fine programmata" sempre presenti in Modifica turno (Cesare 12/12, "a prescindere"): S.rif {inizio, fine}.
// Ordine: S.rif (corretto a mano, o fissato al primo Salva di un turno creato da zero) > programmato importato (PRG / turno.prog.<data>).
function progPiano(seq){ let i0 = null, f0 = null;
  for (const a of seq||[]) { const i = D(a.p_ini); if (!i) continue; const f = D(a.p_fine) || new Date(i.getTime() + (+a.dur||0)*60000); if (!i0 || i < i0) i0 = i; if (!f0 || f > f0) f0 = f; }
  return i0 && f0 ? {inizio:i0.toISOString(), fine:f0.toISOString()} : null; }
function rifDi(T){ if (T && T.rif && T.rif.inizio && T.rif.fine) return {inizio:T.rif.inizio, fine:T.rif.fine, da:"rif"}; // corretto a mano: vince
  let P = T === S ? PRG : null; if (!P && T && T.data) { try { P = JSON.parse(localStorage.getItem(KEYP(T.data))||"null"); } catch(e) {} }
  return P && P.inizio && P.fine ? {inizio:P.inizio, fine:P.fine, da:"programmato"} : null; }
// modulo di equipaggio (CCNL 2.7.D): predefinito MEC3, MEC2 scelto da Cesare in "Modifica turno". Cambia D.1, D.4, D.6 e quindi la fine servizio massima.
// (12/12, Cesare) i moduli e i loro limiti non sono più fissi nel codice: si aggiungono e modificano in Impostazioni (scheda Turno).
// Tutti i valori in minuti. lavoro = D.1 a) durata massima del lavoro giornaliero; fine = D.6 "non oltre la N-esima ora" dall'inizio;
// condotta = D.4 a) condotta effettiva massima (null = nessun limite, come MEC2). Diurno = fascia 5-24, notturno = tocca la fascia 0-5.
