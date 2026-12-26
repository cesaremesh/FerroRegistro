(function(){
"use strict";
let A = null, ws = null, ORA = null, vista = "blocchi", carico = false, tSalva = null, ultimaReg = null, SIM = null, catSel = "", nuovo = "";
const KEY = "turno.accordi", B = window.Blockly;
const adesso = () => new Date().toISOString();
const el = (t, cl, tx) => { const e = document.createElement(t); if (cl) e.className = cl; if (tx != null) e.textContent = tx; return e; };
const bott = (t, fn, cl) => { const b = el("button", cl == null ? "sm" : cl, t); b.type = "button"; b.addEventListener("click", ()=>fn(b)); return b; };
const euro = v => (v < 0 ? "-" : "") + Math.abs(v).toFixed(2).replace(".", ",") + " €", piu = v => (v > 0.004 ? "+" : "") + euro(v);

let TUTTI, GRUPPI, QUALE, voci, frase, inParole, avvisi, maiuscola, num, calcola; // dalla pagina: gli stessi di chi calcola i turni
function leggiTutto(){ const raw = localStorage.getItem(KEY); let v = null; try { v = JSON.parse(raw || "null"); } catch(e) {}
  if (v && Array.isArray(v.accordi)) return v; if (raw) A.metti(KEY, raw); return {versione:1, accordi:[]}; }
let DB = null;
const vivi = () => DB.accordi.filter(a=>!a.eliminato).sort((p, q)=>String(q.aggiornato).localeCompare(String(p.aggiornato)));
function scrivi(){ try { localStorage.setItem(KEY, JSON.stringify(DB)); return true; } catch(e) { return false; } }
function salvaOra(){ clearTimeout(tSalva); tSalva = null; if (!ORA) return; if (ws && vista === "blocchi") daBlocchi(); }
function segna(){ ORA.aggiornato = adesso(); clearTimeout(tVig); tVig = setTimeout(vigore, 0); if (!scrivi()) stato("Memoria piena: l'ultima modifica non è salvata."); else stato(""); }
let elStato = null, elVig = null, tVig = null; const stato = t => { if (elStato) { elStato.textContent = t; elStato.hidden = !t; } };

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

function totMese(L){ const INDS = A.INDS(), v = Object.fromEntries(A.VOCI.map(([k])=>[k, 0])), ar = {}; let nm = 0;
  L.forEach(c=>{ if (!c.x) return; for (const k of Object.keys(v)) if (k !== "notturno" && k !== "assenza") v[k] += c.x.v[k]; nm += c.x.notM; if (c.x.arRate) ar[c.x.arRate] = (ar[c.x.arRate] || 0) + c.x.arM; });
  v.notturno = A.oreArr(nm)*INDS.notturno; v.assenza = Object.entries(ar).reduce((t, [q, w])=>t + A.oreArr(w)*q, 0); return Object.values(v).reduce((p, q)=>p + A.r2(q), 0); }
function simula(acc, mesi){
  const [y, m] = mesi[mesi.length - 1].split("-").map(Number), BL = A.blocchiCtl(A.kPiu(mesi[0] + "-01", -21), A.kPiu(A.kDi(new Date(y, m, 0)), 21)), altri = A.righe().filter(r=>r.accordo !== acc.id), mio = {id:"", nome:acc.nome, regole:acc.regole || [], dal:"0000-01-01", al:null};
  const P = calcola([...altri, mio], mesi, BL), P0 = altri.length ? calcola(altri, mesi, BL) : null, v0 = new Map(P0 ? P0.ctx.map(c=>[c.k, c]) : []), prima = c => P0 ? v0.get(c.k).V1 : c.V0, R = P.R.filter(q=>q.acc === mio), som = (Q, me) => Q ? Q.R.reduce((t, q)=>t + (q.eM[me] || 0), 0) : 0;
  const righe = P.righe.map(r=>{ const n1 = r.note.filter(z=>z.q.acc === mio), C = r.c.com.filter(z=>z.q.acc === mio); return {c:r.c, note:n1.map(z=>z.t), euro:C.reduce((t, z)=>t + z.euro, 0), riposo:C.reduce((t, z)=>t + z.riposo, 0)}; }).filter(r=>r.note.length);
  const D = P.ctx.filter(c=>c.dentro), mes = mesi.map(me=>{ const L = D.filter(c=>c.me === me), s0 = som(P0, me); return {me, n:L.length, oggi:totMese(L) + s0, piu:som(P, me) - s0, irr0:L.filter(c=>prima(c).length).length, irr1:L.filter(c=>c.V1.length).length}; });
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
  if (!L.length) V.append(el("p", "crV", "Nessun accordo. Creane uno con i blocchi, poi accendi In vigore o mandalo come proposta."));
  L.forEach(a=>{ const c = el("div", "crC"), t = el("div", "crCT"), n1 = (a.regole || []).length; t.append(el("h2", "", a.nome), el("p", "", n1 + (n1 === 1 ? " regola" : " regole") + " · modificato il " + new Date(a.aggiornato).toLocaleDateString("it-IT"))); { const r = A.avAttivo(a.id); if (r) t.append(el("p", "crVg", (A.avStato(r) === "futuro" ? "Entra in vigore: " : "In vigore: ") + A.perTesto(r.dal, r.al).replace(/^D/, "d") + (A.avModificato(a.id) ? ". Modifiche in bozza" : ""))); }
    const b = el("div", "crB"); b.append(bott("Apri", ()=>apri(a)), bott("Copia", ()=>{ const q = A.clona(a); q.id = A.FD_id("a"); q.nome = (a.nome + " (copia)").slice(0, 60); q.creato = q.aggiornato = adesso(); (q.regole || []).forEach(r=>{ r.id = A.FD_id("g"); }); DB.accordi.push(q); scrivi(); disegna(true); }),
      bott("Elimina", z=>{ if (A.curatore() && A.avAttivo(a.id)) { if (!c.querySelector(".crA")) c.append(el("p", "crA", "È in vigore: prima spegnilo, poi lo elimini.")); return; } if (!A.doppio(z, "Tocca ancora")) return; const i = DB.accordi.indexOf(a), t1 = adesso(); DB.accordi[i] = {id:a.id, eliminato:t1, aggiornato:t1}; scrivi(); disegna(true); }));
    c.append(t, b); V.append(c); });
  const n0 = bott("Nuovo accordo", ()=>scegliNuovo(V), "go crN"); V.append(n0); }
function scegliNuovo(V){ const d = el("div", "espL crS"); const v = V.querySelector(".crS"); if (v) { v.remove(); return; }
  ESEMPI.forEach(([t, st, f])=>{ const b = bott("", ()=>{ const t1 = adesso(), u = vivi().length + 1, a = {id:A.FD_id("a"), nome:t === "Vuoto" ? "Accordo " + u : t.replace("Esempio: ", "").replace(/^./, z=>z.toUpperCase()), creato:t1, aggiornato:t1, regole:f(), sparsi:[]}; DB.accordi.push(a); scrivi(); apri(a); }, ""); b.append(t, el("small", "", st)); d.append(b); });
  V.append(d); d.scrollIntoView({block:"nearest"}); }
function apri(a){ ORA = a; vista = "blocchi"; SIM = null; ultimaReg = null; disegna(true); window.scrollTo(0, 0); }
function chiudi(){ smonta(); ORA = null; disegna(true); }

const SCH = () => [["blocchi", "Blocchi"], ["parole", "In parole"], ...(A.crOk() ? [["prova", "Simulazione"]] : [])];
function disEditor(V){
  smonta(); V.textContent = ""; if (vista === "prova" && !A.crOk()) vista = "parole";
  const T = el("div", "crT"), bk = bott("", chiudi, "sm crBk"), nm = bott(ORA.nome, ()=>chiedi("Nome dell'accordo", "", ORA.nome, {q:"testo"}, v=>{ ORA.nome = v; segna(); nm.textContent = v; }), "crNome"); bk.setAttribute("aria-label", "Tutti gli accordi"); bk.append(A.icona("sx")); T.append(bk, nm);
  const S = el("div", "crSch"); S.setAttribute("role", "tablist"); SCH().forEach(([k, t])=>{ const b = bott(t, ()=>{ if (vista === k) return; salvaOra(); smonta(); vista = k; disegna(true); }); b.setAttribute("role", "tab"); b.setAttribute("aria-selected", vista === k); if (vista === k) b.classList.add("on"); S.append(b); });
  elStato = el("p", "crSt"); elStato.setAttribute("role", "status"); elStato.hidden = true; elVig = el("div", "crVi"); V.append(T, S, elVig, elStato); vigore();
  if (vista === "blocchi") { const W = el("div", "crW"), box = el("div", "crWs"), Z = el("div", "crZ"); W.append(box, Z);
    const ic = (n1, t, f) => { const b = bott("", f, ""); b.setAttribute("aria-label", t); b.title = t; if (n1.length > 6) b.innerHTML = n1; else b.append(A.icona(n1)); return b; };
    const FR = d => '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
    T.append(ic(FR("M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"), "Annulla", ()=>ws.undo(false)), ic(FR("m15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3"), "Ripeti", ()=>ws.undo(true))); Z.append(ic("piu", "Ingrandisci", ()=>ws.zoomCenter(1)), ic("meno", "Riduci", ()=>ws.zoomCenter(-1)));
    V.append(W); misura(); monta(box); setTimeout(()=>{ if (ws) { misura(); B.svgResize(ws); ordina(); } }, 60); }
  else if (vista === "parole") disParole(V); else disProva(V); }
function vigore(){ if (!elVig || !ORA) return; const h0 = elVig.offsetHeight; elVig.textContent = ""; { const d = el("div", "crMo crPe"); d.append(el("p", "", "Vale per: " + A.avCatTesto(ORA)), bott("Cambia", ()=>A.avCatApri(ORA.id))); elVig.append(d); } if (!A.curatore()) { const d = el("div", "crMo"); d.append(el("p", "", "È una bozza tua: non conta nei turni. La mandi a chi cura i dati."), bott("Vedi la proposta", ()=>{ salvaOra(); A.cuPropAccordo(ORA); })); elVig.append(d); if (h0 !== elVig.offsetHeight && ws && vista === "blocchi") { misura(); B.svgResize(ws); } return; } elVig.append(A.avInterruttore(ORA, "crea")); if (A.avModificato(ORA.id)) { const d = el("div", "crMo"); d.append(el("p", "", "Modifiche in bozza: conta ancora la versione confermata."), bott("Conferma le modifiche", ()=>A.avChiedi("attiva", ORA.id, "crea"))); elVig.append(d); } if (h0 !== elVig.offsetHeight && ws && vista === "blocchi") { misura(); B.svgResize(ws); } }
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
  H1.append(v(A.avAttivo(ORA.id) ? "Senza l'accordo" : "Indennità oggi", euro(Q.oggi)), v("Con l'accordo", euro(Q.oggi + Q.piu)), v("Differenza", piu(Q.piu), Q.piu > .004 ? "su" : ""), v("Turni fuori regola", Q.irr0 + " → " + Q.irr1)); c.append(H1, el("p", "crM", Q.n + (Q.n === 1 ? " turno" : " turni") + ": orari effettivi se il turno è concluso, altrimenti programmati.")); V.append(c);
  if (Q.mes.length > 1) { const t = el("table", "crTb"), r0 = el("tr"); ["Mese", "Oggi", "In più", "Fuori regola"].forEach(z=>r0.append(el("th", "", z))); t.append(r0); Q.mes.forEach(m=>{ const r = el("tr"); r.append(el("td", "", nomeMese(m.me)), el("td", "", euro(m.oggi)), el("td", "", piu(m.piu)), el("td", "", m.irr0 + " → " + m.irr1)); t.append(r); }); const w = el("div", "crC"); w.append(t); V.append(el("h3", "yH", "Mese per mese"), w); }
  V.append(el("h3", "yH", "Regole")); Q.R.forEach(q=>{ const w = el("div", "crC crR"); const d = el("div"); d.append(el("h2", "", q.r.nome), el("p", "", (q.volte ? "Applicata " + voltaTesto(q) : "Mai applicata in questo periodo") + (q.riposo ? " · " + num(q.riposo) + " ore di riposo in più" : ""))); w.append(d, el("b", "", piu(q.euro))); avvisi(q.r).forEach(t=>w.append(el("p", "crA", t))); V.append(w); });
  if (Q.righe.length) { V.append(el("h3", "yH", "Turni interessati")); const w = el("div", "crC crL"); Q.righe.forEach(r=>{ const d = el("div"), s1 = el("div"); s1.append(el("b", "", giorno(r.c.k) + ", " + A.hm(r.c.b.ini) + "-" + A.hm(r.c.b.fin)), ...r.note.map(t=>el("small", "", t))); d.append(s1, el("span", "", r.euro ? piu(r.euro) : r.riposo ? "+" + num(r.riposo) + " h" : euro(0))); w.append(d); }); V.append(w); }
  if (Q.resta.length) { V.append(el("h3", "yH", "Restano fuori regola")); const w = el("div", "crC crL"); Q.resta.forEach(z=>{ const d = el("div"), s1 = el("div"); s1.append(el("b", "", giorno(z.k)), ...z.V1.map(q=>el("small", "", q.t))); d.append(s1); w.append(d); }); V.append(w); }
  V.append(copia("Copia accordo e simulazione", ()=>testoAccordo() + testoSim(Q))); }

function riprendi(r){ const t = adesso(), i = DB.accordi.findIndex(a=>a.id === r.accordo), a = {id:r.accordo, nome:r.nome, creato:i >= 0 && DB.accordi[i].creato || t, aggiornato:t, regole:A.clona(r.regole), sparsi:[]}; A.avCateg(a, r); if (i >= 0) DB.accordi[i] = a; else DB.accordi.push(a); if (ORA && ORA.id === a.id) { if (ws) { clearTimeout(tSalva); tSalva = null; ws.dispose(); ws = null; } ORA = a; firmaV = ""; } scrivi(); return a; }
function categorie(id, c){ const a = DB.accordi.find(x=>x.id === id); if (!a || a.eliminato) return; A.avCateg(a, c); a.aggiornato = adesso(); scrivi(); }
let firmaV = "";
function disegna(forza){ const w = A.prendi(); if (w) { if (ORA && ORA.id !== w.id) smonta(); ORA = vivi().find(a=>a.id === w.id) || riprendi(w.riga); vista = "blocchi"; SIM = null; forza = true; } const V = A.V, f = (ORA ? ORA.id : "") + "|" + vista; if (!forza && firmaV === f && V.childElementCount) { if (ws && V.dataset.via) { delete V.dataset.via; misura(); B.svgResize(ws); } return; }
  firmaV = f; delete V.dataset.via; if (ORA) disEditor(V); else disElenco(V); }
window.frCrea = {pronta:false, avvia(a){ A = a; ({TUTTI, GRUPPI, QUALE, voci, frase, inParole, avvisi, maiuscola, num, calcola} = a.avMot); DB = leggiTutto(); this.pronta = true;
    window.addEventListener("hashchange", ()=>{ if (location.hash !== "#crea") { salvaOra(); if (ws && B.hideChaff) B.hideChaff(); A.V.dataset.via = "1"; } });
    window.addEventListener("pagehide", salvaOra); document.addEventListener("visibilitychange", ()=>{ if (document.hidden) salvaOra(); });
    window.addEventListener("resize", ()=>{ if (ws && location.hash === "#crea") { misura(); B.svgResize(ws); } }); },
  disegna, riprendi, categorie, salva:salvaOra, indietro(){ if (ORA) { chiudi(); return true; } location.replace(location.pathname + location.search + "#mese"); return true; },
  prova(id){ const a = vivi().find(q=>q.id === id); if (!a) return disegna(); salvaOra(); smonta(); ORA = a; vista = "prova"; SIM = null; disegna(true); window.scrollTo(0, 0); }, _simula:(a, m)=>simula(a, m), _ws:()=>ws};
})();
