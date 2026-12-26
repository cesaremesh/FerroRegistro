let bozzaImp = null, benvenuto = false;
const doppio = (b, t) => { // conferma col secondo tocco entro 4 s (niente finestre del browser, che nell'anteprima web non funzionano)
  if (b.dataset.arm) return true; const t0 = b.textContent; b.dataset.arm = "1"; b.textContent = t;
  setTimeout(()=>{ delete b.dataset.arm; b.textContent = t0; }, 4000); return false; };
// (14/12, Cesare) IMPOSTAZIONI UNIFICATE: un solo ingranaggio (barra in basso), su ogni scheda lo stesso pannello, fatto come il menu di un browser.
// Due macrogruppi, Normativa e Retributiva, con i sottogruppi nell'ordine del CCNL. Ai colleghi passano insieme con i Dati base.
// Le modifiche restano bozza (bozzaImp, bozzaInd) finché non si tocca Salva, che salva tutto insieme.
let setPag = "root", setErr = "", setInfo = "";
const SET_NORM = [
  ["profilo", "Contratto e ruolo", "Sezione del CCNL (art. 27 p. 2.7), ruolo, impresa"],
  ["rs", "Riposo settimanale", "Art. 27 p. 2.4: durata minima e ore annue di riposo"],
  ["notti", "Lavoro notturno", "Art. 27 p. 2.5 e 2.7: servizi notturni per anno"],
  ["giorni", "Riposi e notti tra più giorni", "Art. 27 p. 2.7: riposo in residenza, RFR, notti tra due RS e al mese"],
  ["assenze", "Permessi ex festività", "Art. 29 p. 4: giorni spettanti ogni anno. Le ferie si impostano nella scheda Anno"],
  ["moduli", "Moduli di equipaggio", "Art. 27 p. 2.7: lavoro massimo, fine servizio, condotta"]];
const SET_NUM = {
  rs: [["rsOre", "Durata minima del riposo settimanale", "h", "2.4.1: 48 ore consecutive; con accordo aziendale fino a 35 h (2.4.3 a). Ogni intervallo tra due turni lungo almeno così è un RS"],
       ["rsAnno", "Ore annue di riposo", "h", "2.4.2: 3.538 ore. È l'obiettivo (linea verde) nel grafico dell'Anno"]],
  notti: [["nottiAnno", "Servizi notturni per anno", "", "2.7 (A.5, B.5, C.5, D.5) c): 79. Servizio notturno = turno che tocca la fascia 0-5 (1.9). È il limite (linea rossa) nel grafico dell'Anno"]],
  assenze: [["permAnno", "Permessi ex festività per anno", "gg", "Art. 29 p. 4: 4 giorni"]]};
const apriDlg = d => { if (d.open) return; if (d.showModal) d.showModal(); else d.setAttribute("open", ""); };
function apriSet(pag){ cuPv = false; cuAcc = null;
  bozzaImp = JSON.parse(JSON.stringify(IMP)); bozzaInd = JSON.parse(JSON.stringify(INDS)); bozzaNot = notImp(); bozzaWa = waImp(); bozzaPes = null; if (typeof mpUltAggiorna === "function") { mpUltAggiorna(); mpTempiAggiorna(true); } bozzaMap = mpImp(); perSel = null; perQ = null; setErr = ""; setInfo = ""; setPag = typeof pag === "string" ? pag : "root";
  const F = $("dSetF"); F.innerHTML = ""; F.hidden = false;
  const bA = document.createElement("button"); bA.textContent = "Annulla"; bA.addEventListener("click", ()=>$("dSet").close());
  const bS = document.createElement("button"); bS.className = "go"; bS.textContent = "Salva"; bS.addEventListener("click", salvaSet);
  F.append(bA, bS); disegnaSet(); apriDlg($("dSet"));
}
let bozzaNot = null; // (19/12) notifiche nuove
const setSu = p => p === "root" ? null : p === "prop" || p === "posta" ? "base" : p === "av" ? "root" : p === "avd" || p === "avc" ? "avx" : p.startsWith("av:") ? "avx" : (p === "norm" || p === "retr") && perSel ? "perv" : p === "norm" || p === "retr" || p === "notif" || p === "tempi" || p === "mappa" || p === "edm" || p === "loc" || p === "loco" || p === "man" || p === "cam" || p === "spo" || p === "esp" || p === "impm" || p === "avanz" || p === "wa" || p === "base" || p === "dal" || p === "per" ? (p === "dal" && perSel ? "perv" : "root") : p === "avGraf" || p === "avPre" || p === "avAcc" || p === "sim" ? "avanz" : p === "perv" ? "per" : p.startsWith("n:") ? "norm" : "retr";
function vaiSet(p){ if (perSel && (p === "root" || p === "per")) perEsci(); if (cuPv && !(p === "norm" || p === "retr" || /^[nr]:/.test(p))) { cuPv = false; bozzaImp = clona(IMP); bozzaInd = clona(INDS); } if (cuAcc && p !== "dal" && p !== "avd") cuAcc = null; setPag = p; setErr = ""; setInfo = ""; disegnaSet(); $("dSet").scrollTop = 0; }
$("bSetB").addEventListener("click", ()=>{ const u = setSu(setPag); if (u === "avx") { if (setPag === "avc") { avCatFine(); return; } if (setPag === "avd") { avTorna(); return; } const d = avDa; avDa = ""; if (d === "chiudi") $("dSet").close(); else vaiSet(d || "av"); return; } if (u) vaiSet(u); });
function setMenu(C, voci){ const m = document.createElement("div"); m.className = "sMenu";
  voci.forEach(([k, t, sub, fn])=>{ const b = document.createElement("button"); b.type = "button"; const sp = document.createElement("span"); sp.textContent = t;
    const sm = document.createElement("small"); sm.textContent = sub; sp.append(sm); b.append(sp); b.addEventListener("click", ()=>fn ? fn() : vaiSet(k)); m.append(b); });
  C.append(m); return m; }
function disegnaSet(){
  const C = $("dSetC"), p = setPag; C.innerHTML = ""; $("bSetB").hidden = p === "root"; $("dSetF").hidden = p === "per" || p.startsWith("av") || p === "prop" || p === "posta" || p === "base" || p === "esp" || p === "impm" || p === "sim" || p === "avanz" || p === "avGraf" || p === "avPre" || p === "avAcc";
  let tit = "Impostazioni", path = "";
  if (p === "prop") tit = "La tua proposta"; else if (p === "posta") tit = "Proposte"; else if (p === "av") tit = "Accordi in vigore"; else if (p === "avd") tit = avQ && avQ.tipo === "spegni" ? "Spegni l'accordo" : avQ && avAttivo(avQ.id) ? "Conferma le modifiche" : "Metti in vigore"; else if (p === "avc") tit = "Vale per"; else if (p.startsWith("av:")) tit = "Accordo"; else if (p === "norm") tit = "Normativa"; else if (p === "retr") tit = "Retributiva"; else if (p === "notif") tit = "Notifiche"; else if (p === "wa") tit = "Messaggi WhatsApp"; else if (p === "tempi") tit = "Tempi dei tratti"; else if (p === "mappa") tit = "Linee"; else if (p === "edm") tit = "Mappa"; else if (p === "loc") tit = "Località"; else if (p === "loco") tit = "Locomotive"; else if (p === "man") tit = "Manovre"; else if (p === "cam") tit = "Camminamenti"; else if (p === "spo") tit = "Spostamenti"; else if (p === "base") tit = "Dati base"; else if (p === "dal") tit = "Da quando valgono"; else if (p === "per") tit = "Valori nel tempo"; else if (p === "perv") tit = "Valori di un periodo"; else if (p === "esp") tit = "Esporta"; else if (p === "sim") tit = "Simulazione"; else if (p === "impm") tit = "Importa punti e percorsi"; else if (p === "avanz") tit = "Analisi avanzata"; else if (p === "avGraf" || p === "avPre" || p === "avAcc") tit = AV_VOCI.find(x=>x[0] === p)[1];
  else if (p.startsWith("n:")) { tit = (SET_NORM.find(x=>x[0]===p.slice(2))||[0,""])[1]; path = "Normativa"; }
  else if (p.startsWith("r:")) { tit = (SET_IND[+p.slice(2)]||[""])[0]; path = "Retributiva"; }
  if (p === "avGraf" || p === "avPre" || p === "avAcc" || p === "sim") path = "Analisi avanzata";
  $("dSetT").textContent = tit;
  if (path) { const pp = document.createElement("p"); pp.className = "sPath"; pp.textContent = "Impostazioni › " + path; C.append(pp); }
  if (p === "norm" || p === "retr" || p.startsWith("n:") || p.startsWith("r:")) perBanda(C);
  if (p === "root") setRoot(C); else if (p === "prop") cuManda(C); else if (p === "posta") setPosta(C); else if (p === "av") setAccordi(C); else if (p === "avd") setAvData(C); else if (p === "avc") setAvCat(C); else if (p.startsWith("av:")) setAvScheda(C, p.slice(3));
  else if (p === "dal") setDal(C); else if (p === "per") setPer(C); else if (p === "perv") setPerv(C);
  else if (p === "norm") { const n = document.createElement("p"); n.className = "iNota"; n.textContent = "Regole dell'orario di lavoro (CCNL 22/05/2025, art. 27), nell'ordine del contratto. Le usano avvisi, fine servizio massima, Mese e Anno."; C.append(n);
    setMenu(C, SET_NORM.map(([k, t, sub])=>["n:" + k, t, sub])); }
  else if (p === "retr") { const n = document.createElement("p"); n.className = "iNota"; n.textContent = "Importi e soglie delle indennità, nell'ordine del CCNL. Se cambi un importo scegli da quando vale: i turni già svolti tengono quello di allora."; C.append(n);
    setMenu(C, SET_IND.map(([t, rr], i)=>["r:" + i, t, rr.map(r=>r[1]).slice(0,3).join(", ")])); { const b = document.createElement("div"); b.className = "sI baR"; avRichiamo(b, ["altro"], "Altri compensi: "); if (b.childElementCount) C.append(b); }
    const az = document.createElement("div"); az.className = "btns"; const rp = document.createElement("button"); rp.type = "button"; rp.className = "sm"; rp.textContent = "Valori del CCNL";
    rp.addEventListener("click", ()=>{ if (!doppio(rp, "Tocca ancora: rimetto gli importi del CCNL")) return; bozzaInd = conAccordo(bozzaInd, "CCNL", {}); disegnaSet(); });
    az.append(rp); C.append(az); }
  else if (p === "notif") setNotif(C);
  else if (p === "wa") setWa(C);
  else if (p === "edm") mpSetPagMappa(C);
  else if (p === "mappa" || p === "loc") setMappa(C);
  else if (p === "loco") mpSetLoco(C);
  else if (p === "base") setBase(C);
  else if (p === "esp") mpSetEsp(C);
  else if (p === "sim") setSim(C);
  else if (p === "avanz") setMenu(C, AV_VOCI);
  else if (p === "avGraf") setAvGraf(C);
  else if (p === "avPre") setAvPre(C);
  else if (p === "avAcc") setAvAcc(C);
  else if (p === "tempi") setTempi(C);
  else if (p === "impm") mpSetImpm(C);
  else if (p === "man" || p === "cam" || p === "spo") mpSetK(C, p === "man" ? "manovre" : p === "cam" ? "camminamenti" : "spostamenti");
  else if (p === "n:profilo") setProfilo(C);
  else if (p === "n:moduli") setModuli(C);
  else if (p === "n:giorni") setGiorni(C);
  else if (p === "n:rs" || p === "n:notti" || p === "n:assenze") setNumeri(C, SET_NUM[p.slice(2)]);
  else if (p.startsWith("r:")) setGruppoInd(C, +p.slice(2));
  C.classList.remove("cuR"); cuBlocca(C, p); cuBolli(C, p);
  if (setInfo) { const e = document.createElement("p"); e.className = "iNota benv"; e.setAttribute("role", "status"); e.textContent = setInfo; C.prepend(e); }
  if (setErr) { const e = document.createElement("p"); e.className = "err"; e.setAttribute("role", "alert"); e.textContent = setErr; C.append(e); setTimeout(()=>e.scrollIntoView({block:"nearest"}), 0); }
}
const disegnaSetTurno = e => { setErr = e || ""; disegnaSet(); }, disegnaSetInd = disegnaSetTurno; // ridisegna la pagina aperta
function setRoot(C){
  // accordo aziendale: nome e importi di partenza (24/12, Cesare: ai colleghi passa solo con i Dati base)
  const box = document.createElement("div"); box.className = "sAcc sI";
  const h = document.createElement("h3"); h.textContent = "Accordo aziendale"; box.append(h);
  const n = document.createElement("p"); n.className = "iNota"; n.textContent = "Il nome e gli importi da cui parti. Per avere le stesse norme e gli stessi importi dei colleghi usa Dati base, qui sotto: ruolo e retribuzione restano i tuoi."; box.append(n);
  const ra = document.createElement("div"); ra.className = "r tx"; const la = document.createElement("label"); la.htmlFor = "sI_acc"; la.textContent = "Importi di partenza";
  const sa = document.createElement("small"); sa.textContent = "Carica gli importi del CCNL o di un accordo già pronto"; la.append(sa);
  const se = document.createElement("select"); se.id = "sI_acc"; const o0 = document.createElement("option"); o0.value = ""; o0.textContent = "Attuale: " + (bozzaInd.accordo || "CCNL"); se.append(o0);
  Object.entries(ACCORDI).forEach(([k, x])=>{ const o = document.createElement("option"); o.value = k; o.textContent = "Carica " + x.nome; se.append(o); });
  se.addEventListener("change", ()=>{ const x = ACCORDI[se.value]; if (!x) return; bozzaInd = conAccordo(bozzaInd, se.value, x.v); disegnaSet(); });
  ra.append(la, se); box.append(ra);
  const rn = document.createElement("div"); rn.className = "r tx"; const ln = document.createElement("label"); ln.htmlFor = "sI_accN"; ln.textContent = "Nome dell'accordo";
  const inn = document.createElement("input"); inn.id = "sI_accN"; inn.type = "text"; inn.maxLength = 40; inn.value = bozzaInd._accordo != null ? bozzaInd._accordo : bozzaInd.accordo || ""; inn.addEventListener("input", ()=>{ bozzaInd._accordo = inn.value; });
  rn.append(ln, inn); box.append(rn);
  { const m = setMenu(box, [["av", "Accordi in vigore", avConto()]]); m.classList.add("avM"); } // (25/12, Cesare)
  C.append(box);
  // (14/12 sera, Cesare) Normativa e Retributiva sotto la scelta degli accordi
  setMenu(C, [["norm", "Normativa", "Contratto e ruolo, riposo settimanale, notti, permessi, moduli di equipaggio"], ["retr", "Retributiva", "Straordinario, notturno, domenica e festivi, trasferta, assenza dalla residenza, turno"], ["per", "Valori nel tempo", "Da quando valgono norme e importi, valori vecchi da aggiungere, correzioni del passato"], ["notif", "Notifiche", "Promemoria inizio turno, turno rimasto aperto, copia di sicurezza"], ["tempi", "Tempi dei tratti", "Minuti medi tra una stazione e l'altra, da scambiare coi colleghi"], ["wa", "Messaggi WhatsApp", "Partenza e arrivo dei treni: contatti e avviso automatico"], ["base", "Dati base", "Stessi punti, percorsi, norme e importi per tutta l'impresa: versione, aggiornamenti, proposte"], ["edm", "Mappa", "Km di binario visibili, punti e binari da aggiungere, spostare o togliere"], ["loc", "Località", "Base operativa, località preferite e sigle"], ["mappa", "Linee", "Linee preferite: percorso, prestazioni, tempi di percorrenza"], ["loco", "Locomotive", "Tipi di locomotiva per le prestazioni delle linee"], ["man", "Manovre", "Instradamenti di manovra negli scali, tra segnali bassi e punti"], ["cam", "Camminamenti", "Percorsi a piedi tra due punti, in linea retta"], ["spo", "Spostamenti", "Auto, traghetto o autozug tra due punti, con la durata in minuti"], ...(crOk() ? [["avanz", "Analisi avanzata", AV_VOCI.map(x=>x[1]).join(", ")]] : [])]);
  { const bx = document.createElement("div"); bx.className = "sI"; const h = document.createElement("h3"); h.textContent = "Esporta e importa"; const n = document.createElement("p"); n.className = "iNota"; n.textContent = "Scegli cosa mettere nel file: turni, impostazioni, la mappa intera o solo i punti e i percorsi di una località, da passare a un collega o a un altro telefono. Importando non si cancella niente: si aggiunge o si aggiorna.";
    const az = document.createElement("div"); az.className = "btns"; const be = document.createElement("button"); be.type = "button"; be.className = "sm"; be.textContent = "Scegli cosa esportare"; be.addEventListener("click", ()=>vaiSet("esp"));
    const bi = document.createElement("button"); bi.type = "button"; bi.className = "sm"; bi.textContent = "Importa punti e percorsi"; bi.addEventListener("click", ()=>scegliFile()); az.append(be, bi); bx.append(h, n, az); C.append(bx); } // (20/12, Cesare)
  // (17/12) primo avvio guidato: si riapre da qui, con i suggerimenti da capo
  const bv = document.createElement("div"); bv.className = "btns"; const bb = document.createElement("button"); bb.type = "button"; bb.className = "sm"; bb.textContent = "Rivedi il benvenuto e i suggerimenti";
  bb.addEventListener("click", ()=>{ try { localStorage.removeItem("turno.suggerimenti"); } catch(e) {} $("dSet").close(); apriBenv(); }); bv.append(bb); C.append(bv);
  const hd = document.createElement("h3"); hd.textContent = "Dati"; const dd = document.createElement("div"); dd.className = "sDati";
  [["Importa file", "bImp"], ["Esporta", "bEsp"]].forEach(([t, id])=>{ const x = document.createElement("button"); x.type = "button"; x.className = "sm"; x.textContent = t; x.addEventListener("click", ()=>{ if (id === "bImp") { scegliFile(); $("dSet").close(); } else { $("dSet").close(); $(id).click(); } }); dd.append(x); }); // (21/12) Importa: la scelta file parte subito dal tocco
  const dw = document.createElement("div"); dw.className = "sDatiW"; dw.append(hd, dd); C.append(dw);
  const pv = document.createElement("p"); pv.className = "iNota"; pv.append("I dati restano solo sul telefono, tranne quello che mandi tu. "); const al = document.createElement("a"); al.href = "https://cesaremesh.github.io/FerroRegistro/privacy.html"; al.target = "_blank"; al.rel = "noopener"; al.textContent = "Informativa sulla privacy"; pv.append(al); C.append(pv);
}
// (19/12, Cesare) notifiche 1, 3 e 8: le suona l'app Android anche a schermo spento (nella versione web non ci sono)
function setNotif(C){
  const n = document.createElement("p"); n.className = "iNota"; n.textContent = "Avvisi dell'app Android, anche a schermo spento. Si aggiungono a quelli del turno in corso (fine servizio massima, deadline, 6 ore)."; C.append(n);
  const box = document.createElement("div"); box.className = "sI"; const B = bozzaNot;
  const sel = (k, et, nota) => { const r = document.createElement("div"); r.className = "r tx"; const l = document.createElement("label"); l.htmlFor = "sNt_" + k; l.textContent = et; const sm = document.createElement("small"); sm.textContent = nota; l.append(sm);
    const se = document.createElement("select"); se.id = "sNt_" + k; [["1", "Attivo"], ["", "Spento"]].forEach(([v, t])=>{ const o = document.createElement("option"); o.value = v; o.textContent = t; se.append(o); }); se.value = B[k] ? "1" : "";
    se.addEventListener("change", ()=>{ B[k] = !!se.value; disegnaSet(); }); r.append(l, se); box.append(r); };
  sel("inizio", "Promemoria inizio turno", "Prima dell'inizio programmato di ogni turno non ancora iniziato");
  if (B.inizio) { const r = document.createElement("div"); r.className = "r"; const l = document.createElement("label"); l.htmlFor = "sNt_ant"; l.textContent = "Anticipo"; const sm = document.createElement("small"); sm.textContent = "Da 5 a 240 minuti"; l.append(sm);
    const i = document.createElement("input"); i.id = "sNt_ant"; i.type = "text"; i.inputMode = "numeric"; i.value = B._anticipo != null ? B._anticipo : B.anticipo; i.addEventListener("input", ()=>{ B._anticipo = i.value; });
    const u = document.createElement("span"); u.className = "u"; u.textContent = "min"; r.append(l, i, u); box.append(r); }
  sel("aperto", "Turno rimasto aperto", "2 ore dopo la fine programmata, se il turno iniziato non è stato chiuso");
  sel("copia", "Copia di sicurezza", "Una volta al mese, se non hai esportato tutti i dati nell'ultimo mese");
  C.append(box); }
function setNumeri(C, righe){
  const box = document.createElement("div"); box.className = "sI";
  righe.forEach(([k, et, u, nota])=>{ const r = document.createElement("div"), id = "sN_" + k; r.className = "r";
    const l = document.createElement("label"); l.htmlFor = id; l.textContent = et; if (nota) { const s = document.createElement("small"); s.textContent = nota; l.append(s); }
    const i = document.createElement("input"); i.id = id; i.type = "text"; i.inputMode = "decimal"; i.value = bozzaImp["_" + k] != null ? bozzaImp["_" + k] : numIt(bozzaImp[k] != null ? bozzaImp[k] : NORM_BASE[k]);
    i.addEventListener("input", ()=>{ bozzaImp["_" + k] = i.value; });
    const sp = document.createElement("span"); sp.className = "u"; sp.textContent = u; r.append(l, i, sp); avRichiamo(r, [k]); box.append(r); });
  const az = document.createElement("div"); az.className = "btns"; const rp = document.createElement("button"); rp.type = "button"; rp.className = "sm"; rp.textContent = "Valori del CCNL";
  rp.addEventListener("click", ()=>{ righe.forEach(([k])=>{ bozzaImp[k] = NORM_BASE[k]; delete bozzaImp["_" + k]; }); disegnaSet(); });
  az.append(rp); box.append(az); C.append(box);
}
function setGruppoInd(C, gi){
  const [, righe] = SET_IND[gi] || [null, []], box = document.createElement("div"); box.className = "sI";
  righe.forEach(([k, et, u, nota])=>{ const r = document.createElement("div"), id = "sI_" + k; r.className = "r" + (u === "testo" ? " tx" : "");
    const l = document.createElement("label"); l.htmlFor = id; l.textContent = et; if (nota) { const s = document.createElement("small"); s.textContent = nota; l.append(s); }
    const i = document.createElement("input"); i.id = id; i.dataset.k = k;
    if (u === "testo") { i.type = "text"; i.value = bozzaInd._festivi != null ? bozzaInd._festivi : bozzaInd.festivi.join(", "); i.addEventListener("input", ()=>{ bozzaInd._festivi = i.value; }); r.append(l, i); }
    else { i.type = "text"; i.inputMode = "decimal"; i.value = bozzaInd["_" + k] != null ? bozzaInd["_" + k] : numIt(bozzaInd[k]); i.addEventListener("input", ()=>{ bozzaInd["_" + k] = i.value; });
      const sp = document.createElement("span"); sp.className = "u"; sp.textContent = u; r.append(l, i, sp); }
    avRichiamo(r, [k]); box.append(r); });
  C.append(box);
}
const gruppoDiInd = k => { const i = SET_IND.findIndex(([, rr])=>rr.some(r=>r[0]===k)); return i >= 0 ? "r:" + i : "retr"; };
function leggiInd(){ // bozza retributiva -> {o} pronto da salvare, oppure {err, pag}
  const b = bozzaInd, o = INDS_BASE(), et = {}; SET_IND.forEach(([, rr])=>rr.forEach(([k, e])=>{ et[k] = e; }));
  for (const k of Object.keys(o)) { if (k === "versione" || k === "festivi" || k === "accordo") continue;
    const raw = b["_" + k] != null ? b["_" + k] : String(b[k]); const v = Number(String(raw).trim().replace(/\s/g, "").replace(",", "."));
    if (String(raw).trim() === "") { o[k] = 0; continue; }
    if (!isFinite(v) || v < 0) return {err: "Valore non valido: " + (et[k] || k) + ".", pag: gruppoDiInd(k)};
    o[k] = v; }
  if (o.notteDa > 23 || o.notteA > 23) return {err: "La fascia notte va scritta in ore da 0 a 23.", pag: gruppoDiInd("notteDa")};
  if (!o.divOra) return {err: "Il divisore orario non può essere 0.", pag: gruppoDiInd("divOra")};
  const ft = b._festivi != null ? b._festivi : b.festivi.join(","), fv = [];
  for (const x of ft.split(/[,;]+/).map(s=>s.trim()).filter(Boolean)) {
    if (/^pasquetta$/i.test(x)) { fv.push("Pasquetta"); continue; }
    const mm = /^(\d{1,2})[\/.-](\d{1,2})$/.exec(x); if (!mm || +mm[1] < 1 || +mm[1] > 31 || +mm[2] < 1 || +mm[2] > 12) return {err: "Giorno festivo non valido: " + x + " (scrivi gg/mm).", pag: gruppoDiInd("festivi")};
    fv.push(pad(+mm[1]) + "/" + pad(+mm[2])); }
  o.festivi = fv; o.accordo = String(b._accordo != null ? b._accordo : b.accordo || "").trim().slice(0,40) || "Personalizzato"; return {o};
}
function salvaSet(){
  const b = bozzaImp, nomi = b.equipaggi.map(e=>(e.nome||"").trim()), err = (t, p) => { setPag = p; disegnaSetTurno(t); };
  if (nomi.some(x=>!x)) return err("Ogni modulo deve avere un nome.", "n:moduli");
  if (new Set(nomi.map(x=>x.toUpperCase())).size !== nomi.length) return err("Due moduli hanno lo stesso nome.", "n:moduli");
  for (const e of b.equipaggi) for (const fa of ["diurno","notturno"]) { const x = e[fa];
    if (!x.lavoro || !x.fine || (x.condotta != null && !x.condotta) || (x.continua != null && !x.continua)) return err("Manca un orario in " + e.nome + " (" + fa + ").", "n:moduli");
    if (x.lavoro > x.fine) return err(e.nome + " " + fa + ": il lavoro massimo supera l'ora di fine servizio.", "n:moduli"); }
  const lim = {rsOre:[1, 240], rsAnno:[0, 8784], nottiAnno:[0, 366], permAnno:[0, 20]};
  for (const [k, [lo, hi]] of Object.entries(lim)) { if (b["_" + k] == null) continue; const v = Number(String(b["_" + k]).trim().replace(",", "."));
    if (!isFinite(v) || v < lo || v > hi) return err("Valore non valido: " + Object.values(SET_NUM).flat().find(r=>r[0]===k)[1] + ".", "n:" + Object.keys(SET_NUM).find(g=>SET_NUM[g].some(r=>r[0]===k)));
    b[k] = v; }
  for (const [k] of GIORNI_VOCI) { const raw = b["_g_" + k]; if (raw == null) continue; const v = Number(String(raw).trim().replace(",", "."));
    if (String(raw).trim() === "" || !isFinite(v) || v < 0 || v > 99) return err("Valore non valido: " + giorniEt(b.sezione)[k][0] + ".", "n:giorni");
    b.giorni[k] = v; delete b["_g_" + k]; }
  const n = impNorm(b); if (!n) return err("Valori non validi.", "n:moduli");
  const ri = leggiInd(); if (ri.err) return err(ri.err, ri.pag);
  if (cuPv) { cuPropValori(n, ri.o); return; }
  if (bozzaNot && bozzaNot._anticipo != null) { const v = Number(String(bozzaNot._anticipo).trim()); if (!isFinite(v) || v < 5 || v > 240) return err("Anticipo del promemoria: da 5 a 240 minuti.", "notif"); bozzaNot.anticipo = Math.round(v); delete bozzaNot._anticipo; }
  if (!perChiedi(n, ri.o)) return; // prima di salvare: da quando valgono
  { const e = mpSalvaImp(); if (e) return err(e, /base|stazione della mappa: scegli la base/.test(e) ? "loc" : "mappa"); }
  if (bozzaPes) { const e = pvLeggiPesi(); if (e) return err(e, "mappa"); pvSalvaPesi(); }
  if (bozzaWa) { const e = waLeggiBozza(); if (e) return err(e, "wa"); waSalvaImp(bozzaWa); }
  if (bozzaNot) try { const v = fdLeggi(NOT_KEY); if (dbFirma(v || {}) !== dbFirma(bozzaNot)) bozzaNot.aggiornato = dbOra(); localStorage.setItem(NOT_KEY, JSON.stringify(bozzaNot)); } catch(e) {}
  if (!perConferma(n, ri.o)) return err("Memoria dell'app piena: norme e importi non sono cambiati.", setPag); benvenuto = false; $("dSet").close(); msg("Impostazioni salvate sul telefono."); if (S && S.data && !modifica) salva(true); renderTutto(); cuFatta(); // in Modifica turno il giorno resta bozza: si salva col suo Salva
}
function setProfilo(C){
  const Z = SEZ[bozzaImp.sezione] || SEZ.SM;
  if (benvenuto) { const w = document.createElement("p"); w.className = "iNota benv"; w.textContent = "Benvenuto in FerroRegistro. Scegli il tuo contratto e il tuo ruolo: l'app carica i moduli di equipaggio e i limiti del CCNL. Puoi cambiarli quando vuoi dall'ingranaggio in basso a destra (Normativa)."; C.append(w); }
  // (13/12 sera, Cesare) PROFILO: sezione del CCNL, ruolo, impresa
  const pf = document.createElement("div"); pf.className = "sI prof";
  const riga = (et, el, nota) => { const r = document.createElement("div"); r.className = "r tx"; const l = document.createElement("label"); l.textContent = et; el.id = "sP_" + et.replace(/\W+/g, ""); l.htmlFor = el.id;
    if (nota) { const sm = document.createElement("small"); sm.textContent = nota; l.append(sm); } r.append(l, el); pf.append(r); };
  const sz = document.createElement("select"); Object.entries(SEZ).forEach(([k, z])=>{ const o = document.createElement("option"); o.value = k; o.textContent = z.nome; sz.append(o); }); sz.value = bozzaImp.sezione || "SM";
  const ru = document.createElement("select"); ruoliDi(sz.value).forEach(k=>{ const o = document.createElement("option"); o.value = k; o.textContent = RUOLI[k]; ru.append(o); });
  ru.value = ruoliDi(sz.value).includes(bozzaImp.ruolo) ? bozzaImp.ruolo : "PDM";
  const ricarica = () => { bozzaImp.equipaggi = moduliSez(bozzaImp.sezione, bozzaImp.ruolo); bozzaImp.predefinito = bozzaImp.equipaggi[0].nome; bozzaImp.giorni = giorniSez(bozzaImp.sezione, bozzaImp.ruolo); GIORNI_VOCI.forEach(([k])=>delete bozzaImp["_g_" + k]); };
  sz.addEventListener("change", ()=>{ bozzaImp.sezione = sz.value; if (!ruoliDi(sz.value).includes(bozzaImp.ruolo)) bozzaImp.ruolo = "PDM"; 
    ricarica(); disegnaSetTurno(); });
  ru.addEventListener("change", ()=>{ bozzaImp.ruolo = ru.value; ricarica(); disegnaSetTurno(); });
  const im = document.createElement("input"); im.type = "text"; im.maxLength = 40; im.value = bozzaImp.impresa || ""; im.placeholder = "es. Trenord, Mercitalia";
  im.addEventListener("input", ()=>{ bozzaImp.impresa = im.value; });
  riga("Contratto", sz, "CCNL Mobilità/Area AF 22/05/2025, art. 27 p. 2.7: cambiando sezione o ruolo i moduli di equipaggio e i limiti tra più giorni (Normativa) tornano quelli del CCNL"); riga("Ruolo", ru, sz.value === "SM" ? "Nel merci: macchinista o PPT" : "Nel passeggeri: macchinista o capotreno"); riga("Impresa", im);
  { const B = bozzaWa || (bozzaWa = waImp()), nm = document.createElement("input"); nm.type = "text"; nm.maxLength = 60; nm.autocomplete = "off"; nm.value = B.nome || ""; nm.addEventListener("input", ()=>{ B.nome = nm.value; }); riga("Nome e cognome", nm, "Facoltativo: va solo nei messaggi WhatsApp che mandi tu. Non esce con Esporta per i colleghi"); } /* (22/12, Cesare) */
  C.append(pf);
}
// (17/12) riposi, RFR e notti tra più giorni: etichetta e riferimento per sezione. 0 = controllo spento.
function giorniEt(sez){ const X = (SEZ[sez] || SEZ.SM).rif, sm = sez === "SM", c3 = sez === "SP3";
  return {rgD:["Riposo in residenza dopo un turno diurno", X + ".2 a): " + (sm ? "16 ore (14 solo con accordo aziendale, D.2 b)" : "14 ore") + ", dopo un turno nella fascia 5-24"],
    rgN:["Riposo in residenza dopo un turno notturno", X + ".2 a): 18 ore, dopo un turno che tocca la fascia 0-5"],
    rg2N:["Riposo dopo ciascuna di due notti consecutive", sm ? "D.2 a): 22 ore, se tra le due notti non c'è un riposo settimanale" : "Non previsto nel passeggeri (0 = spento)"],
    rg2NR:["Riposo tra le due notti se la 2ª è seguita da RFR", sm ? "D.2 a): le 22 ore si riducono a 18" : "Non previsto nel passeggeri (0 = spento)"],
    rfrMin:["Durata minima dell'RFR", X + ".3 a): 7 ore che toccano la fascia 0-5" + (sez === "SP2" || c3 ? " (" + X + ".3 " + (c3 ? "b" : "a") + "): anche 6 ore se almeno 4 stanno in 0-5)" : "")],
    rfrTraRS:["RFR tra due riposi settimanali", X + ".3 " + (c3 ? "c" : "b") + "): 2" + (sm ? " (3 solo con accordo aziendale)" : "")],
    rfrMese:["RFR al mese", X + ".3 " + (c3 ? "c" : "b") + "): " + (sez === "SP2" ? "5 per il macchinista, 4 per il capotreno" : "5")],
    assMax:["Assenza dalla residenza con RFR", X + ".3 " + (c3 ? "d" : "c") + "): andata + RFR + ritorno, al massimo 24 ore"],
    rfrSomma:["Lavoro di andata + ritorno con RFR", X + ".1 a): " + (sm || sez === "SP2" ? "16" : "17") + " ore in tutto"],
    nTraRS:["Servizi notturni tra due riposi settimanali", X + ".5 a): " + (sm ? "3, purché il 3° non sia consecutivo al precedente e tocchi la fascia 0-5 per non più di 1 ora" : "2")],
    nMese:["Servizi notturni al mese", X + ".5 b): " + (sm ? "12" : "11")]}; }
function setGiorni(C){
  const sez = bozzaImp.sezione, et = giorniEt(sez), g = bozzaImp.giorni = bozzaImp.giorni || giorniSez(sez, bozzaImp.ruolo);
  const n = document.createElement("p"); n.className = "iNota"; n.textContent = "Controlli tra un turno e l'altro (" + (SEZ[sez] || SEZ.SM).nome + "). Valgono i turni salvati nel telefono: orari effettivi per quelli conclusi, programmati per gli altri. I giorni che non li rispettano sono elencati sotto il Mese. 0 = controllo spento."; C.append(n);
  const box = document.createElement("div"); box.className = "sI";
  GIORNI_VOCI.forEach(([k, u])=>{ if (sez !== "SM" && (k === "rg2N" || k === "rg2NR") && !g[k] && bozzaImp["_g_" + k] == null) return;
    const r = document.createElement("div"), id = "sG_" + k; r.className = "r";
    const l = document.createElement("label"); l.htmlFor = id; l.textContent = et[k][0]; const sm = document.createElement("small"); sm.textContent = et[k][1]; l.append(sm);
    const i = document.createElement("input"); i.id = id; i.type = "text"; i.inputMode = "decimal"; i.value = bozzaImp["_g_" + k] != null ? bozzaImp["_g_" + k] : numIt(g[k]);
    i.addEventListener("input", ()=>{ bozzaImp["_g_" + k] = i.value; });
    const sp = document.createElement("span"); sp.className = "u"; sp.textContent = u; r.append(l, i, sp); avRichiamo(r, [k]); box.append(r); });
  const az = document.createElement("div"); az.className = "btns"; const rp = document.createElement("button"); rp.type = "button"; rp.className = "sm"; rp.textContent = "Valori del CCNL";
  rp.addEventListener("click", ()=>{ bozzaImp.giorni = giorniSez(sez, bozzaImp.ruolo); GIORNI_VOCI.forEach(([k])=>delete bozzaImp["_g_" + k]); disegnaSet(); });
  az.append(rp); box.append(az); C.append(box);
}
function setModuli(C){
  const Z = SEZ[bozzaImp.sezione] || SEZ.SM, ricarica = () => { bozzaImp.equipaggi = moduliSez(bozzaImp.sezione, bozzaImp.ruolo); bozzaImp.predefinito = bozzaImp.equipaggi[0].nome; };
  const n = document.createElement("p"); n.className = "iNota";
  n.textContent = "Moduli di equipaggio e limiti (" + Z.nome + ") usati per fine servizio massima, deadline e avvisi. Diurno = fascia 5-24; notturno = turni che toccano la fascia 0-5. Il modulo del giorno si sceglie in Modifica turno; il predefinito vale per i giorni nuovi.";
  C.append(n);
  const merci = Z === SEZ.SM, pdb = senzaCond(bozzaImp.ruolo);
  bozzaImp.equipaggi.forEach((e, i)=>{
    const box = document.createElement("div"); box.className = "eq";
    const t = document.createElement("div"); t.className = "eqT";
    const nm = document.createElement("input"); nm.type = "text"; nm.value = e.nome; nm.maxLength = 16; nm.setAttribute("aria-label", "Nome del modulo"); nm.autocapitalize = "characters";
    nm.addEventListener("input", ()=>{ const vecchio = e.nome; e.nome = nm.value.trim(); if (bozzaImp.predefinito === vecchio) bozzaImp.predefinito = e.nome; });
    const pd = document.createElement("label"); pd.className = "pd"; const r = document.createElement("input"); r.type = "radio"; r.name = "impPd"; r.checked = bozzaImp.predefinito === e.nome;
    r.addEventListener("change", ()=>{ bozzaImp.predefinito = e.nome; }); pd.append(r, document.createTextNode("Predefinito"));
    t.append(nm, pd); box.append(t);
    const tb = document.createElement("table");
    tb.innerHTML = "<thead><tr><th></th><th>Diurno</th><th>Notturno</th></tr></thead>";
    const body = document.createElement("tbody"), opz = {condotta:[], continua:[]};
    const righe = [["lavoro","Lavoro massimo",Z.lav], ["fine","Fine servizio entro", merci ? "D.6, dall'inizio" : Z.fine + ", dall'inizio (lavoro + 1 h)"]];
    if (!pdb) righe.push(["condotta","Condotta effettiva",Z.cond], ["continua","Condotta continuativa",Z.cond]);
    righe.forEach(([k, et, rif])=>{
      const tr = document.createElement("tr"), th = document.createElement("td"); th.innerHTML = et + "<small>" + rif + "</small>"; tr.append(th);
      ["diurno","notturno"].forEach(fa=>{ const td = document.createElement("td"), inp = document.createElement("select");
        inp.setAttribute("aria-label", et + " " + fa + " " + e.nome);
        const v = e[fa][k], v0 = v == null && opz[k] ? (k === "condotta" ? (fa==="diurno" ? 390 : 330) : 300) : v; durOpz(inp, v0);
        inp.addEventListener("change", ()=>{ e[fa][k] = +inp.value; });
        if (opz[k]) { opz[k].push([inp, fa]); inp.disabled = e[fa][k] == null; }
        td.append(inp); tr.append(td); });
      body.append(tr); });
    tb.append(body); box.append(tb);
    if (!pdb) [["condotta","Ha un limite di condotta effettiva"], ["continua","Ha un limite di condotta continuativa"]].forEach(([k, et])=>{
      const lc = document.createElement("label"); lc.className = "lc"; const cb = document.createElement("input"); cb.type = "checkbox"; cb.checked = e.diurno[k] != null || e.notturno[k] != null;
      cb.addEventListener("change", ()=>{ opz[k].forEach(([inp, fa])=>{ inp.disabled = !cb.checked; e[fa][k] = cb.checked ? +inp.value : null; }); });
      lc.append(cb, document.createTextNode(et)); box.append(lc); });
    if (bozzaImp.equipaggi.length > 1) { const b = document.createElement("div"); b.className = "eqB"; const x = document.createElement("button"); x.className = "sm stop"; x.type = "button"; x.textContent = "Elimina " + (e.nome || "modulo");
      x.addEventListener("click", ()=>{ if (!doppio(x, "Tocca ancora per eliminare")) return; bozzaImp.equipaggi.splice(i, 1); if (!bozzaImp.equipaggi.some(z=>z.nome===bozzaImp.predefinito)) bozzaImp.predefinito = bozzaImp.equipaggi[0].nome; disegnaSetTurno(); });
      b.append(x); box.append(b); }
    C.append(box);
  });
  const az = document.createElement("div"); az.className = "btns";
  const ag = document.createElement("button"); ag.type = "button"; ag.className = "sm"; ag.textContent = "+ Aggiungi equipaggio";
  ag.addEventListener("click", ()=>{ const m = JSON.parse(JSON.stringify(bozzaImp.equipaggi.find(z=>z.nome===bozzaImp.predefinito) || bozzaImp.equipaggi[0]));
    let k = 1; while (bozzaImp.equipaggi.some(z=>z.nome==="NUOVO"+(k>1?k:""))) k++; m.nome = "NUOVO" + (k>1?k:""); bozzaImp.equipaggi.push(m); disegnaSetTurno();
    const ul = $("dSetC").querySelectorAll(".eq input[type=text]"); const u = ul[ul.length-1]; if (u) { u.focus(); u.select(); } });
  const rp = document.createElement("button"); rp.type = "button"; rp.className = "sm"; rp.textContent = "Valori del CCNL";
  rp.addEventListener("click", ()=>{ if (!doppio(rp, "Tocca ancora: " + bozzaImp.equipaggi.length + " moduli tornano al CCNL")) return; ricarica(); disegnaSetTurno(); });
  az.append(ag, rp); C.append(az);
}
// (13/12 sera, Cesare) L: Impostazioni indennità. Elenco approvato da Cesare; i valori di partenza sono quelli del CCNL 22/05/2025.
let bozzaInd = null;
const SET_IND = [
  ["Base per straordinario e festivo", [["retribMensile","Retrib. mensile per calcolo maggiorazioni","€","Importo mensile totale, lo scrivi tu (si divide per il divisore orario). Con 0 straordinario e festivo valgono 0 €."], ["divOra","Divisore orario","","CCNL art. 68: 160"], ["divGiorno","Divisore giornaliero","","26"]]],
  ["Straordinario (art. 74)", [["strFerDiu","Feriale diurno","%"], ["strFerNot","Feriale notturno","%"], ["strFesDiu","Festivo o domenica, diurno","%"], ["strFesNot","Festivo o domenica, notturno","%"], ["notteDa","Fascia notte: dalle ore","h","Vale per straordinario e notturno"], ["notteA","Fascia notte: alle ore","h"]]],
  ["Notturno (art. 75)", [["notturno","Notturno","€/h","Ore nella fascia notte, sommate nel mese; oltre 30' = ora intera"], ["pernott","Pernottazione","€/g","Con assenza dalla residenza di notte, non con la trasferta"]]],
  ["Domenica e festivi (art. 76)", [["domenicale","Domenicale","€","Intero oltre la soglia, metà fino alla soglia"], ["sogliaDom","Soglia domenicale","h"], ["pasqua","Domenica di Pasqua","€"], ["festivoPct","Festivo orario","%","Della retribuzione oraria, per ogni ora nel festivo; si somma al domenicale"], ["festivi","Giorni festivi","testo","gg/mm separati da virgola; Pasquetta = lunedì dopo Pasqua"]]],
  ["Trasferta (art. 77)", [["trasferta","Trasferta","€/g","Turno oltre la soglia lunga"], ["sogliaTrasf","Soglia lunga","h"], ["forfait","Forfait","€","Turno oltre la soglia breve"], ["sogliaForf","Soglia breve","h"], ["pasto","Pasto, rimborso massimo","€","Non ancora usato"]]],
  ["Assenza dalla residenza (art. 77)", [["arSenza","Senza RFR","€/h"], ["arCon","Con RFR","€/h"], ["arNotte","Accompagnamento notte","€/h"], ["sogliaAR","Assenza minima","h"], ["arConfSenza","Confine/estero senza RFR","€/h","Non ancora usati (per ora niente scelta confine)"], ["arConfCon","Confine/estero con RFR","€/h"], ["arConfNotte","Confine/estero accompagnamento notte","€/h"]]],
  ["Turno e ticket (art. 81)", [["turno","Indennità di turno","€/g","Per giornata di presenza (art. 81 b)"], ["ticket","Ticket","€/turno"]]],
  ["Ferie, mutua e permessi", [["oreAssenza","Ore per giorno","h","38/5 = 7,6 h (permesso ex festività: 7h36' su 5 giorni, 6h20' su 6)"]]]];
const numIt = v => String(Math.round(v*100)/100).replace(".", ",");
$("bSet").addEventListener("click", ()=>apriSet());
// (13/12 sera, Cesare) primo avvio di un collega: nessuna impostazione e nessun turno sul telefono = si apre il profilo.
// Chiuso senza salvare: restano i valori predefiniti (merci, MEC3), salvati per non richiederlo a ogni apertura.
$("dSet").addEventListener("close", ()=>{ if (!benvenuto) return; benvenuto = false; if (!localStorage.getItem(IMP_KEY)) impSalva(IMP); });
// (17/12, Cesare: "Sì mi va bene così") PRIMO AVVIO GUIDATO: parte solo con l'app vuota (niente impostazioni né turni) e si riapre dall'ingranaggio.
// 1 profilo (impresa, contratto, ruolo) -> 2 base dell'impresa (file nel gruppo o valori CCNL) -> 3 come inserire i turni (a mano, file, vuoto, esempio).
// Dopo il benvenuto compaiono una volta sola alcuni suggerimenti (turno.guida = "1", già visti in turno.suggerimenti).
