const rinfresca = ()=>{ if (premuto || drag || regolando || calDrag || (mTr && mTr.armato)) return; if (location.hash === "#mappa" && (typeof MP !== "undefined" && (MP.poiNuovo || MP.dis) || /^(INPUT|SELECT|TEXTAREA)$/.test((document.activeElement || {}).tagName || ""))) return; /* (20/12, Cesare) il nuovo punto perdeva il nome: niente ridisegno mentre scrivi sulla mappa */ if (!$("vA").contains(document.activeElement) || document.activeElement.tagName==="BUTTON") renderTutto(); };
setInterval(rinfresca, 30000);
const to = setTimeout(()=>{ if (!db) $("save").textContent = "Salvataggio: solo su questo telefono (archivio non raggiungibile)."; }, 10000);
if (!IN_ART) { clearTimeout(to); db = LOCALE; $("save").textContent = "Archivio sul telefono."; carica($("dd").value); try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch(e) {} }
setTimeout(()=>{ if (FD.nuovo) msg("Attenzione: i dati sono di una versione più nuova di FerroRegistro. Aggiorna l'app: questa li legge ma potrebbe non mostrarli tutti.");
  else if (FD.danneggiati.length) msg("Alcuni dati non erano leggibili: ne ho tenuto una copia (" + FD.danneggiati.join(", ") + "). Il resto è a posto."); }, 1500); // (20/12) formato dati stabile
// (10/12) Importa: file dei turni ({"turni":[...]}, uno o più giorni) o un file esportato da qui (backup)
$("bImp").addEventListener("click", ()=>scegliFile());
// (21/12, Cesare) sull'app installata (Samsung) la scelta file non si apriva dall'ingranaggio: il click passava per 3 tasti dopo la chiusura del menu.
// Ora ogni "Importa" crea un campo file dentro la finestra aperta (fuori dalla finestra la pagina è inerte) e lo apre nello stesso tocco; nessun filtro sul tipo (Android spesso salva i .json con un altro tipo).
function scegliFile(){ if (simBlocca()) { if ($("dSet").open) $("dSet").close(); return; } const box = document.querySelector("dialog[open]") || document.body, i = document.createElement("input"); i.type = "file";
  i.style.cssText = "position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0"; i.addEventListener("change", ()=>{ const f = i.files && i.files[0]; i.remove(); if (f) importaFile(f); });
  box.append(i); i.click(); }
$("fImp").addEventListener("change", ()=>{ const f = $("fImp").files[0]; $("fImp").value = ""; if (f) importaFile(f); });
// (22/12, Cesare) errori precisi (prima ogni errore diceva "File non valido") e, dopo i turni, il Mese si apre sul mese importato.
// errImp = errore con il testo già pronto da mostrare; gli altri errori si traducono nel catch.
const errImp = t => Object.assign(new Error(t), {imp:true});
const mesiImp = ds => [...new Set(ds.map(d=>String(d).slice(0,7)))].filter(m=>/^\d{4}-(0[1-9]|1[0-2])$/.test(m)).sort();
const meseIt = m => MESI[+m.slice(5) - 1] + " " + m.slice(0,4);
function importaFile(f){ if (simBlocca()) return; const nome = "\"" + (f.name || "file") + "\""; msg("Leggo " + nome + "...");
  return f.text().catch(()=>{ throw errImp("Non riesco a leggere " + nome + ". Se è su un archivio online (es. Drive), scaricalo prima sul telefono."); }).then(t=>{ let j; const gg = [];
    if (!t.trim()) throw errImp(nome + " è vuoto: scaricalo di nuovo.");
    try { j = JSON.parse(t.replace(/^\uFEFF/, "")); } catch(e) { throw errImp(nome + " non è un file JSON, oppure è arrivato incompleto: scaricalo di nuovo."); }
    if (!j || typeof j !== "object") throw errImp(nome + " non contiene turni né dati di FerroRegistro.");
    const dest = db || LOCALE, ops = [], perP = perTurni().length > 0; let nt = 0, ns = 0, saltati = 0;
    if (j.app === "ferroregistro-base" || j.app === "ferroregistro-proposta") { msg(""); baApri(j); return; } // (24/12, Cesare) base dell'impresa
    if (j.app === "ferroregistro-tempi") { if (j.schema > FD_SCHEMA || j.versione > 1) throw errImp(nome + " è di una versione più nuova di FerroRegistro: aggiorna prima l'app."); pvApri(j); return; }
    if (j.app === "ferroregistro-mappa") { if (cuNo()) return; msg(""); mpImpChiedi(j); return; } // (21/12, Cesare) prima si vede cosa entra
    if (j && j.app === "ferroregistro-accordo" && j.valori) { // (13/12 sera) file accordo di prima del 24/12: sostituisce importi e regole, non la retribuzione
      const v = {}; Object.entries(j.valori).forEach(([k, x])=>{ if (!PERSONALI.includes(k)) v[k] = x; });
      const n = indsNorm(conAccordo(INDS, String(j.nome||"Accordo importato"), v)); if (!n) throw new Error("accordo");
      let ni = null; const jn = j.normativa;
      if (jn && typeof jn === "object") { // (14/12) normativa dell'accordo: il ruolo resta il mio; i moduli si prendono solo se l'accordo è dello stesso ruolo
        const sez = SEZ[jn.sezione] ? jn.sezione : IMP.sezione, ruolo = ruoliDi(sez).includes(IMP.ruolo) ? IMP.ruolo : "PDM", stessi = jn.ruolo === ruolo && Array.isArray(jn.equipaggi);
        ni = impNorm(Object.assign({}, IMP, {sezione:sez, ruolo, impresa: jn.impresa || IMP.impresa, rsOre:jn.rsOre, rsAnno:jn.rsAnno, nottiAnno:jn.nottiAnno, giorni: jn.giorni || (sez !== IMP.sezione ? giorniSez(sez, ruolo) : IMP.giorni)},
          stessi ? {equipaggi:jn.equipaggi, predefinito:jn.predefinito} : sez !== IMP.sezione || ruolo !== IMP.ruolo ? {equipaggi:moduliSez(sez, ruolo), predefinito:null} : {})); }
      if (perTurni().length) { if (!$("dSet").open) apriSet(); if (perSel) perEsci(); if (ni) bozzaImp = clona(ni); bozzaInd = clona(n); setPag = "root"; msg(""); salvaSet(); return; } // ci sono turni passati: si sceglie da quando vale
      perSalva(ni || IMP, n);
      if ($("dSet").open) { bozzaImp = JSON.parse(JSON.stringify(IMP)); bozzaInd = JSON.parse(JSON.stringify(INDS)); setInfo = "Accordo \"" + n.accordo + "\" caricato e salvato" + (ni ? ": normativa e retributiva." : ": retributiva."); disegnaSet(); }
      renderTutto(); msg("Accordo \"" + n.accordo + "\" caricato nelle impostazioni" + (ni ? " (normativa e retributiva)." : " (retributiva).")); return; }
    const turni = Array.isArray(j) ? j : j.turni ? (Array.isArray(j.turni) ? j.turni : Object.values(j.turni)) : j.attivita ? [j] : [];
    // (14/12) due turni programmati con la stessa data (o "turno": 2): il secondo va nel 2° turno del giorno (data~2)
    turni.forEach((x, i)=>{ if (x && x.data && x.attivita && !/~2$/.test(x.data) && (x.turno === 2 || turni.slice(0, i).some(z=>z && z.data === x.data && z.turno !== 2))) turni[i] = x = Object.assign({}, x, {data: id2(x.data)}); });
    turni.forEach(x=>{ if (x && x.data && x.attivita) { nt++; gg.push(x.data); ops.push(dest.collection("turni").doc(x.data).set(x)); if (dest !== LOCALE) LOCALE.collection("turni").doc(x.data).set(x); } });
    // (24/12, Cesare) "se voglio reinserirli li deve mettere e basta": un turno importato torna anche sul giorno da cui era stato eliminato (svuotato).
    // Restano com'erano ferie, mutua e altre assenze, i giorni ceduti con FerroMercato e quelli che il file stesso (copia di sicurezza) dà per eliminati.
    const leggiS = d => { try { return JSON.parse(localStorage.getItem(KEY(d))||"null"); } catch(e) { return null; } }, sv = j.servizi || {}, tornati = new Set(); let fermi = 0;
    gg.forEach(d=>{ const s = leggiS(d) || giornoDati(d).s, s1 = leggiS(dataDi(d)), v = sv[d]; if (s1 && s1.assenza) { fermi++; return; } if (!s || !s.svuotato || v && (v.svuotato || v.assenza)) return; if (s.scambio) { fermi++; return; }
      const n = Object.assign(vuoto(d), s.note ? {note:s.note} : {}, {aggiornato:new Date().toISOString()}); tornati.add(d); localStorage.setItem(KEY(d), JSON.stringify(n)); if (!dest.locale) ops.push(dest.collection("servizi").doc(d).set(n)); });
    Object.entries(sv).forEach(([d, v])=>{ if (!v || !v.seq || tornati.has(d) && !v.seq.length) return;
      let att = null; try { att = JSON.parse(localStorage.getItem(KEY(d))||"null"); } catch(e) {}
      if (att && att.aggiornato && v.aggiornato && att.aggiornato > v.aggiornato && !tornati.has(d) && !(att.svuotato && !att.assenza && !att.scambio && v.seq.length)) { saltati++; return; } // non sovrascrivo un giorno più recente
      ns++; if (!v.fuso) v.fuso = DB_FUSO; localStorage.setItem(KEY(d), JSON.stringify(v)); if (!dest.locale) ops.push(dest.collection("servizi").doc(d).set(v)); });
    [...gg, ...Object.keys(sv)].forEach(d=>{ delete MD[d]; meseCar.delete(d.slice(0,7)); }); // la copia in memoria di un giorno appena eliminato non deve coprire quello importato
    let ni = 0; { const q = perImporta(j, perP); ni = q.n; saltati += q.s; } // (12/12) impostazioni e importi: solo se il file è più recente; (24/12) mai sui turni passati di questo telefono
    if (j.altri && typeof j.altri === "object") dbUnisci(j.altri); // (25/12)
    if (Array.isArray(j.rfr)) j.rfr.forEach(x=>{ if (Array.isArray(x) && x.length === 2 && !RFR.some(z=>z[0]===x[0] && z[1]===x[1])) { RFR = RFR.filter(z=>z[0]!==x[0] && z[1]!==x[1]); RFR.push([String(x[0]), String(x[1])]); ni = 1; } });
    rfrSalva(); if (ferImporta(j)) ni = 1; if (avImporta(j, perP)) ni = 1;
    if (j.tracce && typeof j.tracce === "object") Object.entries(j.tracce).forEach(([k, v])=>{ if (/^[a-z0-9]+$/.test(k) && Array.isArray(v) && localStorage.getItem("turno.traccia." + k) == null) localStorage.setItem("turno.traccia." + k, JSON.stringify(v)); }); // (24/12) percorsi dei turni svolti
    const haMappa = localStorage.getItem(MP_IMPK) != null;
    let na = 0; if (j.altri && typeof j.altri === "object") { Object.entries(j.altri).forEach(([k, v])=>{ // (20/12) mappa, FerroMercato, appunti...: solo se qui mancano
      if (!fdNostra(k) || k === FD_SK || typeof v !== "string" || /^turno\.(v2|prog)\./.test(k) || (k === "turno.base" && haMappa) || [IMP_KEY, INDS_KEY, RFR_KEY, PER_KEY, FER_KEY, AV_KEY, DB_ELIM, DB_COLL].includes(k) || localStorage.getItem(k) != null) return;
      try { localStorage.setItem(k, v); na++; } catch(e) {} }); if (na) try { fdMigra(0); } catch(e) {} }
    dbAvvio(); // (25/12) i dati vecchi appena arrivati prendono fuso e codici
    const jm = j.mappa && j.mappa.app === "ferroregistro-mappa" ? j.mappa : null; /* (21/12, Cesare) file con la mappa dentro (pagina Esporta) */
    if (!nt && !ns && !ni && !na && !saltati) { if (jm) { msg(""); mpImpChiedi(jm); return; } throw errImp(nome + " non contiene turni né dati di FerroRegistro."); }
    return Promise.all(ops).then(()=>{ if (jm) mpImpChiedi(jm); const mm = mesiImp(gg); if (mm.length && !jm) { meseInd = false; meseV = mm[mm.length - 1]; if (location.hash !== "#mese") { window.addEventListener("hashchange", ()=>msg(esito, true), {once:true}); location.hash = "mese"; } } // il cambio scheda svuota il messaggio: si rimette
      const cose = []; if (nt) cose.push(nt + (nt === 1 ? " turno" : " turni") + (!mm.length ? "" : mm.length > 2 ? " da " + meseIt(mm[0]) + " a " + meseIt(mm[mm.length - 1]) : " di " + mm.map(meseIt).join(" e ")));
      if (ns) cose.push(ns + (ns === 1 ? " giorno già svolto o modificato" : " giorni già svolti o modificati")); if (ni) cose.push("impostazioni"); if (na) cose.push(na + " altri dati (mappa, appunti...): l'app si riavvia");
      const esito = (cose.length ? "Importati da " + nome + ": " + cose.join(", ") : "Da " + nome + " non c'era niente di nuovo da importare") + (fermi ? ". " + (fermi === 1 ? "Un giorno resta com'era" : fermi + " giorni restano com'erano") + ": assenza o scambio" : "") + (saltati ? " (" + saltati + " lasciati com'erano perché più recenti qui)" : "") + "."; msg(esito, true); meseCache.mese = null; carica($("dd").value); if (na) setTimeout(()=>location.reload(), 2500); });
  }).catch(e=>{ console.warn("importa", e); const piena = e && (e.name === "QuotaExceededError" || e.code === 22);
    msg(e && e.imp ? e.message : piena ? "Memoria dell'app piena: " + nome + " non è stato importato tutto. Esporta una copia dei dati prima di liberare spazio." : "Non riesco a importare " + nome + ": il contenuto non è quello di un file di FerroRegistro (" + (e && e.message || "errore") + ")."); });
}
// (22/12) file aperto o condiviso da un'altra app di Android ("Apri con" FerroRegistro): lo passa nativo.js
window.frImporta = (nome, testo) => { if ($("dSet").open) $("dSet").close(); return importaFile(new File([testo], nome || "file.json", {type:"application/json"})); };
// (13/12, Cesare) ESPORTA: il tasto chiede cosa esportare. Del turno del giorno scelto: PDF, Excel o JSON; oppure tutti i dati (come prima).
// PDF ed Excel si generano qui sul telefono, senza librerie esterne e senza rete.
const simBlocca = () => { if (!frSim) return false; setTimeout(()=>msg("Sei in simulazione: per esportare, importare o condividere esci prima dalla simulazione."), 0); return true; };
function condividi(nome, blob, tipo, testo){ if (simBlocca()) return; // testo = messaggio che accompagna il file
  const file = new File([blob], nome, {type:tipo});
  if (navigator.canShare && navigator.canShare({files:[file]})) { navigator.share({files:[file], title:nome, ...(testo ? {text:testo} : {})}).catch(()=>{}); return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href), 5000);
}
const dataIt = d => { const [y, m, g] = dataDi(d).split("-").map(Number); return GIORNI[new Date(y, m-1, g).getDay()] + " " + pad(g) + "/" + pad(m) + "/" + y + (nTurno(d) === 2 ? " (2° turno)" : ""); };
const STATI = {prog:"programmata", corso:"in corso", fatta:"fatta"};
function righeTurno(){ // le righe comuni a PDF ed Excel
  return S.seq.map((a,i)=>{ const pi = D(a.p_ini), pf = fineProg(a), ei = D(a.inizio), ef = a.fine ? D(a.fine) : null;
    const dm = ei && ef ? Math.round((ef - ei)/M) : Math.round(+a.dur||0);
    return {n:i+1, a, tipo:a.tipo, treno:a.treno||"", loco:a.loco||"", da:a.da||"", al:a.a||"", pi, pf, ei, ef, dm, eff: !!(ei && ef), fermo: Math.round(a.fermo||0), stato: STATI[a.stato]||a.stato, note:a.note||"", col: getComputedStyle(document.documentElement).getPropertyValue(GR[gruppo(a.tipo)][1]).trim() || "#999999"}; });
}
function riepilogo(){ // valori di testa e riepilogo comuni a PDF ed Excel
  const LM = limiti(), RF = rifDi(S) || progPiano(S.seq), fp = S.seq.length ? finePrevista(new Date()) : null, ind = calcInd(S, false);
  const ef = S.seq.filter(a=>a.inizio), eI = ef.length ? new Date(Math.min(...ef.map(a=>D(a.inizio).getTime()))) : null;
  const fF = S.seq.filter(a=>a.fine), eF = fF.length ? new Date(Math.max(...fF.map(a=>D(a.fine).getTime()))) : null;
  const cond = S.seq.filter(a=>["treno","loco"].includes(gruppo(a.tipo))).reduce((s,a)=>s + (a.inizio && a.fine ? (D(a.fine)-D(a.inizio))/M : (+a.dur||0)), 0);
  return {LM, RF, fp, ind, eI, eF, lav: eI && eF ? Math.round((eF - eI)/M) : null, cond: Math.round(cond), mec: mecDi()};
}
