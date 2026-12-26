// ===== (24/12, Cesare) NORME E IMPORTI: da quando vale un cambio, valori nel tempo, base dell'impresa =====
// Regola: un cambio vale in avanti. I turni passati si toccano solo se la persona lo sceglie, vedendo prima la differenza, e può tornare indietro (turno.periodi.corretto).
var perSel = null, perQ = null; // periodo che si sta modificando {da, a}; domanda "Da quando valgono"
function perData(d){ const [y, m, g] = d.split("-").map(Number); return g + " " + MESI[m-1] + " " + y; }
function perTesto(da, a){ return !da && !a ? "Da sempre" : !da ? "Dall'inizio fino al " + perData(a) : a ? "Dal " + perData(da) + " al " + perData(a) : "Dal " + perData(da) + " in poi"; }
function perFine(L, dal){ const p = L[L.findIndex(x=>x.dal === dal) + 1]; return p ? kPiu(p.dal, -1) : null; }
function perE(t, p, ...f){ const e = Object.assign(document.createElement(t), p || {}); e.append(...f.filter(x=>x != null)); return e; }
function perRiq(C, ...f){ const b = perE("div", {className:"sI baR"}, ...f); C.append(b); return b; }
function perTit(C, t){ C.append(perE("h3", {className:"baT", textContent:t})); }
function perNota(t){ return perE("p", {className:"iNota", textContent:t}); }
function perAvviso(t, w){ const e = perE("div", {className:"baA" + (w ? " w" : "")}, t); e.setAttribute("role", "status"); return e; }
function perTasto(t, fn, cl){ const b = perE("button", {type:"button", className:cl || "sm", textContent:t}); b.addEventListener("click", ()=>fn(b)); return b; }
function perScelta(nome, on, t, s, fn){ const i = perE("input", {type:"radio", name:nome, checked:on}); i.addEventListener("change", fn); return perE("label", {className:"peS"}, i, perE("span", {}, t, perE("small", {textContent:s}))); }
function perGiorno(et, id, v, fn, min, max){ const i = perE("input", {type:"date", id, value:v || ""}); if (min) i.min = min; if (max) i.max = max; i.addEventListener("change", ()=>fn(i.value)); return perE("label", {}, et, i); }
// voci cambiate, scritte per una persona: [{t: nome, x: "prima → dopo"}]
function perRighe(C, sez){ const out = [], v = (x, u) => x == null ? "nessuno" : (typeof x === "number" ? numIt(x) : String(x)) + (u ? " " + u : ""), add = (t, a, b, u) => out.push({t, x:v(a, u) + " → " + v(b, u)});
  const voci = {}; SET_IND.forEach(([, rr])=>rr.forEach(([k, e, u])=>{ voci[k] = [e, u]; })); Object.values(SET_NUM).flat().forEach(([k, e, u])=>{ voci[k] = [e, u]; }); const G = giorniEt(sez), un = Object.fromEntries(GIORNI_VOCI);
  for (const c of C) { if (c.g === "g") { add(G[c.k][0], c.a, c.b, un[c.k]); continue; }
    if (c.k === "festivi") { const a = c.a || [], b = c.b || [], p = b.filter(x=>!a.includes(x)), m = a.filter(x=>!b.includes(x)); out.push({t:"Giorni festivi", x:[p.length ? "aggiunti " + p.join(", ") : "", m.length ? "tolti " + m.join(", ") : ""].filter(Boolean).join("; ") || "ordine diverso"}); continue; }
    if (c.k === "equipaggi") { const M = new Map((c.a || []).map(e=>[e.nome, e])); for (const e of c.b || []) { const a = M.get(e.nome); M.delete(e.nome); if (!a) { out.push({t:"Modulo " + e.nome, x:"nuovo"}); continue; }
        for (const f of ["diurno", "notturno"]) for (const [k, n] of [["lavoro", "lavoro massimo"], ["fine", "fine servizio"], ["condotta", "condotta"], ["continua", "condotta continuativa"]]) if (a[f][k] !== e[f][k]) out.push({t:e.nome + " " + f + ", " + n, x:(a[f][k] ? mins(a[f][k]) : "nessun limite") + " → " + (e[f][k] ? mins(e[f][k]) : "nessun limite")}); }
      for (const n of M.keys()) out.push({t:"Modulo " + n, x:"tolto"}); continue; }
    if (c.k === "sezione") add("Contratto", (SEZ[c.a] || {}).nome, (SEZ[c.b] || {}).nome); else if (c.k === "ruolo") add("Ruolo", RUOLI[c.a], RUOLI[c.b]); else if (c.k === "predefinito") add("Modulo predefinito", c.a, c.b); else if (c.k === "accordo") add("Nome dell'accordo", c.a, c.b);
    else add((voci[c.k] || [c.k])[0], c.a, c.b, (voci[c.k] || [])[1]); }
  return out; }
function perElenco(C, sez){ return perRighe(C, sez).map(r=>perE("div", {className:"baV"}, perE("div", {}, r.t, perE("small", {textContent:r.x})))); }
// quanto cambiano i mesi passati con i periodi L: [{m, a:[€ con ticket, segnalazioni], b:[…]}], solo i mesi diversi
function perMesi(L, da, a){ const mm = [...new Set(perTurni(da, a).map(k=>k.slice(0, 7)))], conta = () => mm.map(m=>{ const t = indMese(m).tot; return [r2(t.tot + t.ticket), repMese(m).n]; }), A = conta(), B = conPeriodi(L, conta);
  return mm.map((m, i)=>({m, a:A[i], b:B[i]})).filter(x=>x.a[0] !== x.b[0] || x.a[1] !== x.b[1]); }
function perTabella(M){ const T = perE("table", {className:"peT"}), riga = (tag, L) => { const r = perE("tr", {}); L.forEach(x=>r.append(perE(tag, {}, ...[].concat(x)))); T.append(r); }, d = v => (v > 0 ? "+" : "") + eur(v); riga("th", ["Mese", "Prima", "Dopo"]);
  M.forEach(x=>riga("td", [[meseIt(x.m)].concat(x.a[1] !== x.b[1] ? perE("small", {textContent:"Segnalazioni: da " + x.a[1] + " a " + x.b[1]}) : []), eur(x.a[0]), [eur(x.b[0]), perE("small", {textContent:d(r2(x.b[0] - x.a[0]))})]]));
  if (M.length > 1) riga("td", ["Differenza", "", d(r2(M.reduce((s, x)=>s + x.b[0] - x.a[0], 0)))]); return T; }
function perCorr(M){ return {quando:new Date().toISOString(), fino:perDa(), prima:clona(perLista()), mesi:M.map(x=>[x.m, x.a, x.b])}; }
// --- Salva nelle impostazioni: con turni passati e valori cambiati si chiede prima da quando valgono
function perChiedi(n, i){ const rif = perSel ? perAt(perLista(), perSel.da) : {imp:IMP, inds:INDS}, C = perDiff(rif, {imp:n, inds:i}), da = perSel ? perSel.da : "", a = perSel ? perSel.a : null;
  if (!C.length || !perTurni(da, a).length) { perQ = perSel ? {come:{da, a, rif}} : null; return true; }
  if (setPag !== "dal" || !perQ || !perQ.C) { const solo = C.every(c=>c.k === "retribMensile" && !c.a); perQ = {C, sez:n.sezione, tipo: perSel ? "sel" : solo ? "errore" : "avanti", data:perDa()}; vaiSet("dal"); return false; } // retribuzione scritta per la prima volta: di solito mancava anche prima
  const e = perErrore(); if (e) { setErr = e; disegnaSet(); return false; } const d = perQda(); perQ.come = {da:d, a, ...(perSel ? {rif} : {})}; if (perTurni(d, a).length) perQ.come.corr = perCorr(perMesi(perCon(perLista(), C, d, a), d, a)); return true; }
function perQda(){ return perQ.tipo === "sel" ? perSel.da : perQ.tipo === "errore" ? perInizio(perQ.C) : perQ.data; }
// da quando le voci da correggere hanno il valore di oggi: un periodo nato per un'altra voce non conta
function perInizio(C){ const L = perLista(); let i = L.indexOf(perAt(L, oggi())); while (i > 0 && C.every(c=>JSON.stringify(perOgg(L[i-1], c.g)[c.k]) === JSON.stringify(c.a))) i--; return L[i].dal; }
function perErrore(){ const d = perQ.data; if (perQ.tipo === "avanti" && (!d || d < perDa())) return "Scegli una data dal " + perData(perDa()) + " in poi."; if (perQ.tipo === "retro" && (!d || d >= perDa())) return "Scegli una data prima del " + perData(perDa()) + "."; return ""; }
function perConferma(n, i){ const ok = perSalva(n, i, perQ && perQ.come); if (ok) { perQ = null; perSel = null; } return ok; }
function setDal(C){ if (!perQ || !perQ.C) { C.append(perNota("Niente da confermare.")); return; } const Q = perQ, set = (t, d) => () => { Q.tipo = t; if (d) Q.data = d; setErr = ""; disegnaSet(); };
  perTit(C, "Cosa cambia"); perRiq(C, ...perElenco(Q.C, Q.sez));
  if (perSel) { perTit(C, "Quando"); perRiq(C, perNota(perTesto(perSel.da, perSel.a) + ".")); }
  else { perTit(C, "Da quando"); const dal = perInizio(Q.C), b = perRiq(C, perScelta("perT", Q.tipo === "avanti", "Da una data in avanti", "Il caso normale: i turni già svolti non cambiano", set("avanti", perDa())),
      perScelta("perT", Q.tipo === "errore", "Correggi un errore", "Il valore era sbagliato " + (dal ? "dal " + perData(dal) : "dall'inizio") + ": ricalcola anche i turni già svolti", set("errore")),
      perScelta("perT", Q.tipo === "retro", "Accordo retroattivo", "Vale da una data passata: ricalcola i turni da quel giorno", set("retro", kPiu(oggi().slice(0, 7) + "-01", 0) < perDa() ? oggi().slice(0, 7) + "-01" : kPiu(perDa(), -1))));
    if (Q.tipo !== "errore") b.append(perE("div", {className:"peD"}, perGiorno("Valgono dal", "perDal", Q.data, v=>{ Q.data = v; setErr = ""; disegnaSet(); }, Q.tipo === "avanti" ? perDa() : null, Q.tipo === "retro" ? kPiu(perDa(), -1) : null))); }
  perTit(C, "Turni passati"); const e = perErrore(); if (e) { perRiq(C, perNota(e)); return; } const da = perQda(), a = perSel && perSel.a;
  if (!perTurni(da, a).length) { perRiq(C, perAvviso("I turni già svolti non cambiano: tengono i valori di allora.")); return; }
  const M = perMesi(perCon(perLista(), Q.C, da, a), da, a); perRiq(C, M.length ? perTabella(M) : perNota("Indennità, ticket e segnalazioni dei mesi passati restano uguali."), M.length ? perNota("Indennità più ticket, turni già svolti.") : null, perAvviso("Salvando ricalcoli i turni già svolti. Se ci ripensi li rimetti com'erano da Valori nel tempo.", true)); }
// --- Valori nel tempo
function perEntra(da, a){ const p = perAt(perLista(), da); perSel = {da, a, bi:bozzaImp, bn:bozzaInd}; bozzaImp = clona(p.imp); bozzaInd = clona(p.inds); vaiSet("perv"); }
function perEsci(){ bozzaImp = perSel.bi; bozzaInd = perSel.bn; perSel = null; perQ = null; }
function perBanda(C){ const F = perLista().filter(p=>p.dal > oggi()); if (perSel) C.append(perAvviso("Stai modificando i valori di un solo periodo. " + perTesto(perSel.da, perSel.a) + ".")); else if (F.length) C.append(perAvviso("Questi sono i valori di oggi. Altri valgono dal " + F.map(p=>perData(p.dal)).join(" e dal ") + ": li trovi in Valori nel tempo.")); }
function setPerv(C){ C.append(perNota(perTesto(perSel.da, perSel.a) + ". Cambia i valori che allora erano diversi, poi tocca Salva: gli altri periodi non cambiano.")); setMenu(C, [["norm", "Normativa", "Riposi, notti, permessi, moduli di equipaggio"], ["retr", "Retributiva", "Importi, soglie e retribuzione mensile"]]); }
var perN = {da:"", a:""};
function setPer(C){ const L = perLista(), o = oggi(), cor = (fdLeggi(PER_KEY) || {}).corretto;
  C.append(perNota("Ogni turno usa norme e importi in vigore il giorno in cui inizia. Per il riposo tra due turni conta il giorno del secondo."));
  if (cor && Array.isArray(cor.mesi) && perValidi(cor.prima)) { perTit(C, "Passato corretto"); perRiq(C, perNota("Il " + perData(kDi(new Date(cor.quando))) + " hai ricalcolato i turni già svolti."), cor.mesi.length ? perTabella(cor.mesi.map(([m, a, b])=>({m, a, b}))) : null,
    perTasto("Rimetti il passato com'era", b=>{ if (!doppio(b, "Tocca ancora: torna com'era")) return; const P = perValidi(cor.prima), N = perComponi([...P.map(p=>p.dal).filter(d=>d < cor.fino), ...L.map(p=>p.dal).filter(d=>d > cor.fino), cor.fino], d=>perAt(d < cor.fino ? P : L, d)); if (!perScrivi(N, null)) { setErr = "Memoria dell'app piena: non è cambiato niente."; disegnaSet(); return; } bozzaImp = clona(IMP); bozzaInd = clona(INDS); renderTutto(); setErr = ""; setInfo = "I turni passati sono tornati com'erano."; disegnaSet(); })); }
  perTit(C, "Periodi"); [...L].reverse().forEach((p, i)=>{ const j = L.length - 1 - i, a = perFine(L, p.dal), ora = p === perAt(L, o); const b = perRiq(C, perE("div", {className:"baV"}, perE("div", {}, perTesto(p.dal, a), perE("small", {textContent:ora ? "In uso adesso" : p.dal > o ? "Non ancora in vigore" : "Per i turni di allora"}))));
    if (j) b.append(...perElenco(perDiff(L[j-1], p), p.imp.sezione)); const az = perE("div", {className:"baB"}); if (L.length > 1) az.append(perTasto("Modifica", ()=>perEntra(p.dal, a)));
    if (p.dal > o) az.append(perTasto("Togli", q=>{ if (!doppio(q, "Tocca ancora")) return; if (!perScrivi(perUnisci(L.filter(x=>x !== p)))) { setErr = "Memoria dell'app piena: non è cambiato niente."; } disegnaSet(); })); if (az.children.length) b.append(az); });
  perTit(C, "Valori diversi in un altro periodo"); perRiq(C, perNota("Per esempio gli importi di prima di un aumento. Lascia vuoto il primo giorno se valevano dall'inizio."), perE("div", {className:"peD"}, perGiorno("Dal", "perDa", perN.da, v=>{ perN.da = v; }), perGiorno("Al", "perA", perN.a, v=>{ perN.a = v; })),
    perTasto("Scegli i valori", ()=>{ const {da, a} = perN; if (!a || da && da > a) { setErr = !a ? "Scrivi l'ultimo giorno in cui valevano." : "Il primo giorno viene dopo l'ultimo."; disegnaSet(); return; } perN = {da:"", a:""}; perEntra(da, a); })); }
// --- impostazioni da un file "Tutti i dati": su un telefono con turni passati valgono da adesso in poi
function perImporta(j, passato){ const imp = fdConserva(j.impostazioni, impNorm(j.impostazioni)), ii = fdConserva(j.indennita, indsNorm(j.indennita)), nuovo = (x, y) => !!x && (!y.aggiornato || !!x.aggiornato && x.aggiornato > y.aggiornato), ci = nuovo(imp, IMP), cn = nuovo(ii, INDS), s = (imp && !ci ? 1 : 0) + (ii && !cn ? 1 : 0); if (!ci && !cn) return {n:0, s};
  let F = null, cor, q = null; try { q = JSON.parse(j.altri[PER_KEY]); F = perValidi(q.periodi); cor = q.corretto; } catch(e) {} F = F || [{dal:"", imp:imp || IMP, inds:ii || INDS}]; const own = perLista(), T = perDa(), tutto = !passato || !IMP.aggiornato && !INDS.aggiornato, dal = L => L.map(p=>p.dal);
  const mio = d => perAt(own, d), suo = d => { const f = perAt(F, d), m = mio(d); return Object.assign({}, f, {imp:ci ? f.imp : m.imp, inds:cn ? f.inds : m.inds}); };
  const N = tutto ? perComponi([...dal(own), ...dal(F)], suo) : perComponi([...dal(own), T, ...dal(F).filter(d=>d > T)], d=>d < T ? mio(d) : suo(d));
  if (!perScrivi(N, tutto && cor ? cor : undefined, tutto ? q : null)) throw new DOMException("piena", "QuotaExceededError"); return {n:1, s}; }
// --- norme e importi nella base dell'impresa: el.norme {periodi:[{dal, imp, inds}]}, mai la retribuzione mensile
function norVoce(p){ const o = {dal:p.dal, imp:{giorni:clona(p.imp.giorni)}, inds:{}}; PER_IMP.forEach(k=>{ o.imp[k] = clona(p.imp[k]); }); PER_INDS.forEach(k=>{ if (!PERSONALI.includes(k)) o.inds[k] = clona(p.inds[k]); }); return o; }
function norSano(n){ const L = n && perValidi(n.periodi); return L ? {periodi:perUnisci(L.map(norVoce))} : null; }
function norEl(){ return {periodi:perUnisci(perLista().map(norVoce))}; }
// valori p di una persona con quelli della base n: restano suoi retribuzione, ruolo e, se li aveva corretti, i permessi. Le ferie non ci sono: sono personali (turno.ferie). o = base di prima; solo = voci da toccare
function norUsa(p, n, o, solo){ const q = clona(p), I = q.imp, N = n.imp, si = k => !solo || solo.has(k), sez = si("isezione") ? N.sezione : I.sezione, ruolo = ruoliDi(sez).includes(I.ruolo) ? I.ruolo : "PDM", stessi = N.sezione === sez && N.ruolo === ruolo, cs = sez !== I.sezione; I.sezione = sez; I.ruolo = ruolo;
  for (const k of ["rsOre", "rsAnno", "nottiAnno"]) if (si("i" + k)) I[k] = N[k]; for (const k of ["permAnno"]) if (si("i" + k) && I[k] === (o ? o.imp[k] : NORM_BASE[k])) I[k] = N[k];
  I.giorni = I.giorni || {}; for (const [k] of GIORNI_VOCI) if (si("g" + k) || cs) { if (k !== "rfrMese" || stessi) I.giorni[k] = N.giorni[k]; else if (cs) I.giorni[k] = giorniSez(sez, ruolo)[k]; }
  if (stessi) { if (si("iequipaggi") || cs) I.equipaggi = clona(N.equipaggi); } else if (cs) I.equipaggi = moduliSez(sez, ruolo); if (!I.equipaggi.some(e=>e.nome === I.predefinito)) I.predefinito = stessi && I.equipaggi.some(e=>e.nome === N.predefinito) ? N.predefinito : I.equipaggi[0].nome;
  for (const k of PER_INDS) if (!PERSONALI.includes(k) && si("n" + k)) q.inds[k] = clona(n.inds[k]); return q; }
// periodi del telefono con la base N al posto di O: in avanti sempre, prima solo se si = true e solo per le voci che la base ha corretto
function norPiano(N, O, si){ const T = perDa(), own = perLista(), nl = N.periodi, ol = O && O.periodi, dal = L => L.map(p=>p.dal), passate = ol ? [...new Set([...dal(nl), ...dal(ol)])].filter(d=>d < T).sort() : [], dv = d => new Set(perDiff(perAt(ol, d), perAt(nl, d)).map(c=>c.g + c.k));
  const L = perComponi([...dal(own), T, ...dal(nl).filter(d=>d > T), ...(si ? passate : [])], d=>{ const p = perAt(own, d); if (d >= T) return norUsa(p, perAt(nl, d), ol && perAt(ol, d)); if (!si || !ol) return p; const s = dv(d); return s.size ? norUsa(p, perAt(nl, d), perAt(ol, d), s) : p; });
  return {L, da:passate.find(d=>dv(d).size), T}; }
function norDecidi(N, O){ let P = norPiano(N, O, false), si = null; if (P.da != null) { const Q = norPiano(N, O, true), own = perLista(), date = [...new Set([...own, ...Q.L].map(p=>p.dal))].filter(d=>d < P.T); if (date.some(d=>perDiff(perAt(own, d), perAt(Q.L, d)).length)) { if (perTurni(P.da).length) si = Q; else P = Q; } } return {no:P, si}; }
function norInf(N, O){ return N ? {periodi:norPiano(N, O, false).L} : {}; }
function norPagina(C, N, O){ if (!N) return {inf:()=>({}), si:()=>false, chiede:false}; const D = norDecidi(N, O), T = D.no.T, own = perLista(), Q = baPend, M = D.si ? perMesi(D.si.L, D.si.da) : [];
  perTit(C, "Norme e importi"); const b = perRiq(C); let prima = "", n = 0; for (const d of [T, ...D.no.L.map(p=>p.dal).filter(d=>d > T)]) { const p = perAt(D.no.L, d), c = perDiff(perAt(own, d), p), f = JSON.stringify(c.map(x=>[x.g, x.k, x.b])); if (!c.length || f === prima) { prima = f; continue; } prima = f; n++; b.append(perE("small", {className:"baP", textContent:"Dal " + perData(d)}), ...perElenco(c, p.imp.sezione)); }
  b.append(perNota((n ? "" : "Sono già uguali ai tuoi. ") + "La retribuzione mensile non arriva dal file: resta quella che hai scritto tu."));
  if (D.si) { perTit(C, "Turni passati"); perRiq(C, perNota("Questa versione corregge dei valori " + (D.si.da ? "dal " + perData(D.si.da) : "fin dall'inizio") + ", quando avevi già dei turni. Scegli tu."), M.length ? perTabella(M) : perNota("Indennità, ticket e segnalazioni dei mesi passati restano uguali."),
      perScelta("norSi", !Q.si, "Lascia il passato com'è", "I turni già svolti tengono i valori di allora", ()=>{ Q.si = false; disegnaSet(); }), perScelta("norSi", !!Q.si, "Correggi i turni passati", "Si ricalcolano con i valori nuovi. Puoi tornare indietro da Valori nel tempo", ()=>{ Q.si = true; disegnaSet(); })); }
  return {chiede:!!D.si, si:()=>!!(D.si && Q.si), inf:()=>D.si && Q.si ? {periodi:D.si.L, corr:perCorr(M)} : {periodi:D.no.L}}; }
function norRighe(O, N){ if (!O) return [{s:"n", k:"norme", id:"norme", x:"Norme e importi dell'accordo", t:"Normativa e retributiva, senza la tua retribuzione mensile"}]; const out = []; let prima = "";
  for (const d of [...new Set([...O.periodi, ...N.periodi].map(p=>p.dal))].sort()) { const p = perAt(N.periodi, d), c = perDiff(perAt(O.periodi, d), p), f = JSON.stringify(c.map(x=>[x.g, x.k, x.b])); if (c.length && f !== prima) perRighe(c, p.imp.sezione).forEach(r=>out.push({s:"m", k:"norme", id:r.t + d, x:r.t + ": " + r.x, t:d ? "Dal " + perData(d) : "Dall'inizio"})); prima = f; } return out; }
function norAvvisi(O, N, A){ const out = [[A && A.length ? "Chi riceve il file può leggere e inoltrare gli importi e gli accordi in vigore. Le bozze non escono." : "Chi riceve il file può leggere e inoltrare gli importi dell'accordo.", ""]]; if (O) { const d = [...new Set([...O.periodi, ...N.periodi].map(p=>p.dal))].sort().find(d=>perDiff(perAt(O.periodi, d), perAt(N.periodi, d)).length); if (d != null && d < oggi()) out.push(["Alcuni valori cambiano da prima di oggi (" + (d ? "dal " + perData(d) : "dall'inizio") + "). Ogni collega vedrà la differenza e deciderà se correggere i suoi turni passati.", "w"]); } return out; }
function norMie(N){ if (!N) return []; const T = perDa(), p = perAt(perLista(), T), n = perAt(N.periodi, T); return perRighe(perDiff(norUsa(p, n, n), p), p.imp.sezione).map(r=>({s:"m", k:"norme", id:r.t, x:r.t + ": " + r.x, t:"Norme e importi"})); }
