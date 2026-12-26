const TIPI = [["Briefing","brief",5],["Udt On","loco",20],["Prova freno","loco",30],["Accessorie","loco",15],["Manovra","loco",20],
  ["Treno","treno",60],["Scorta","scorta",60],
  ["Udt Off","loco",10],["Camminamento","attesa",5],["Attesa","attesa",15],["Sosta di servizio","attesa",30],["Riserva","attesa",60],
  ["Pausa","pausa",30],["Spostamento","auto",90],["Vettura","vettura",60],["Guida auto","auto",90],["Rif. Veicolo","attesa",30],["Scuola","aula",240],["Ufficio","aula",240],["Altro","attesa",15],["Debriefing","brief",5]];
const GR = {brief:["Briefing/debriefing","--c-al"],loco:["Accessoria sulla locomotiva","--c-acc"],treno:["Condotta del treno","--c-treno"],scorta:["Scorta del treno (PPT, capotreno): non condotta","--c-sc"],attesa:["Attesa o sosta","--c-al"],pausa:["Pausa","--c-pa"],auto:["Trasferimento in auto (non condotta)","--c-sp"],vettura:["Vettura: viaggio di servizio su treno passeggeri (non condotta, non pausa)","--c-sp"],aula:["Scuola/ufficio","--c-al"]};
// (Cesare 13/12) nomi brevi: i turni salvati con i nomi vecchi vengono letti col nome nuovo
const ALIAS_TIPI = {"Messa in servizio UDT":"Udt On","Messa fuori servizio UDT":"Udt Off","Carica E":"Rif. Veicolo"} /* (19/12, Cesare) Carica E → Rif. Veicolo */, tipoN = t => ALIAS_TIPI[t] || t;
const gruppo = t => (TIPI.find(x=>x[0]===tipoN(t))||["","attesa",15])[1];
// icone stilizzate accanto all'attività (scelta di Cesare): trenino, omino che cammina, divano, automobilina
const SVGL = (d) => `<svg viewBox="0 0 40 24" width="37" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`; // icona larga (treno con carri)
const SVG = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
// (Cesare 13/12) Udt On / Udt Off: pantografo che sale verso il filo / scende (filo tratteggiato), freccia della direzione
const PT_TETTO = '<path stroke-width="1.6" d="M1.5 21h21"/><path stroke-width="1.3" d="M6.5 18.8h7M8 18.8V21M12 18.8V21"/>', PT_FILO = (on) => `<path stroke-width="1.1" d="M1 2.6h22"${on?'':' stroke-dasharray="1.8 1.6"'}/>`, PT_PANT = (yt, yc, xs) => `<path stroke-width="1.4" d="M10 18.8L${10-xs} ${yc}L10 ${yt}L${10+xs} ${yc}z"/><path stroke-width="1.7" d="M5.2 ${yt}h9.6"/><path stroke-width="1.2" d="M5.2 ${yt}q-1.4 0-1.6 1.4M14.8 ${yt}q1.4 0 1.6 1.4"/>`;
const ICONE = {
  fronte: SVG('<path stroke-width="1.3" d="M8.2 1.2h7.6M9.6 1.4l2.4 2.4 2.4-2.4"/><path stroke-width="1.7" d="M7.4 3.9h9.2c1 0 1.8.6 2.1 1.5l1.9 6.1v6.3c0 .9-.6 1.5-1.5 1.5H4.9c-.9 0-1.5-.6-1.5-1.5v-6.3l1.9-6.1c.3-.9 1.1-1.5 2.1-1.5z"/><path stroke-width="1.4" d="M7.5 8.4h9l1 3.7h-11z"/><g class="fari" fill="currentColor" stroke-width="1.1"><circle cx="12" cy="6.1" r="1"/><circle cx="7" cy="15.5" r="1.5"/><circle cx="17" cy="15.5" r="1.5"/></g><path stroke-width="1.3" d="M10.4 15.5h3.2M6.6 19.5v1.6M17.4 19.5v1.6"/><path stroke-width="1.5" d="M1.8 22.6h20.4"/>'), // (24/12, Cesare) Treno: locomotiva di fronte, 3 fari
  baule: SVG('<path d="M3.5 11.2V8.6C3.5 6.2 5.4 4.5 8 4.5h8c2.6 0 4.5 1.7 4.5 4.1v2.6z"/><path d="M3.5 11.2h17v7.3c0 .6-.4 1-1 1h-15c-.6 0-1-.4-1-1z"/><path stroke-width="1.3" d="M7.6 4.7v14.8M16.4 4.7v14.8"/><rect x="10.3" y="9.6" width="3.4" height="4" rx=".6" fill="currentColor" stroke-width="1.1"/>'), // (Cesare 13/12) Scorta
  udtOn: SVG(PT_FILO(true) + PT_TETTO + PT_PANT(3.9, 11.4, 4.6) + '<path stroke-width="1.6" d="M20.6 17V7M18.2 9.4l2.4-2.5 2.4 2.5"/>'),
  udtOff: SVG(PT_FILO(false) + PT_TETTO + PT_PANT(12.6, 15.7, 5.4) + '<path stroke-width="1.6" d="M20.6 5v9.6M18.2 12.2l2.4 2.5 2.4-2.5"/>'),
  loco: SVG('<path stroke-width="1.6" d="M1.8 15V10.2l1.9-2.7h16.6l1.9 2.9V15z"/><path stroke-width="1.1" d="M20.5 8.4l1.1 1.8h-2.6V8.4zM3.5 8.4l-1 1.8h2.4V8.4zM7.5 11h9"/><path stroke-width="1.1" d="M10 7.5l2-2.3-1.6-1M9.6 4.1h2.2"/><path stroke-width="1.3" d="M3.6 16.4h6.2M14.2 16.4h6.2"/><circle cx="5.2" cy="17.6" r="1.15" fill="currentColor" stroke="none"/><circle cx="8.2" cy="17.6" r="1.15" fill="currentColor" stroke="none"/><circle cx="15.8" cy="17.6" r="1.15" fill="currentColor" stroke="none"/><circle cx="18.8" cy="17.6" r="1.15" fill="currentColor" stroke="none"/><path stroke-width="1" d="M.8 19.6h22.4"/>'),
  treno: SVGL('<path stroke-width="1.5" d="M22.6 15v-4.6l1.6-2.4h13l1.6 2.6V15z"/><path stroke-width="1" d="M37.5 8.8l.9 1.5h-2.1V8.8zM24.9 8.8l-.8 1.5h2V8.8zM27.5 11.2h6.5"/><path stroke-width="1" d="M29.4 8l1.7-2-1.4-.9M29 5.1h1.9"/><path stroke-width="1.5" d="M1.6 10.2h8.8V15H1.6zM12 10.2h8.8V15H12z"/><path stroke-width="1" d="M10.4 13.6H12M20.8 13.6h1.8"/><circle cx="3.6" cy="16.6" r="1" fill="currentColor" stroke="none"/><circle cx="8.4" cy="16.6" r="1" fill="currentColor" stroke="none"/><circle cx="14" cy="16.6" r="1" fill="currentColor" stroke="none"/><circle cx="18.8" cy="16.6" r="1" fill="currentColor" stroke="none"/><circle cx="24.6" cy="16.8" r="1" fill="currentColor" stroke="none"/><circle cx="27" cy="16.8" r="1" fill="currentColor" stroke="none"/><circle cx="33.6" cy="16.8" r="1" fill="currentColor" stroke="none"/><circle cx="36" cy="16.8" r="1" fill="currentColor" stroke="none"/><path stroke-width="1" d="M.6 18.6h38.8"/>'),
  vettura: SVGL('<path stroke-width="1.5" d="M3 15V9.6c0-1.1.9-2 2-2h28.5c1 0 1.8.5 2.3 1.3l2 3.2c.2.4.3.8.3 1.2V15z"/><path stroke-width="1.1" d="M6.5 9.8h3.6v2.6H6.5zM12.6 9.8h3.6v2.6h-3.6zM18.7 9.8h3.6v2.6h-3.6zM24.8 9.8h3.6v2.6h-3.6zM31 9.8h2.6l1.6 2.6H31zM3 13.6h34.8"/><path stroke-width="1.3" d="M5.6 16.4h7M25.4 16.4h7"/><circle cx="7.2" cy="17.6" r="1.1" fill="currentColor" stroke="none"/><circle cx="11" cy="17.6" r="1.1" fill="currentColor" stroke="none"/><circle cx="27" cy="17.6" r="1.1" fill="currentColor" stroke="none"/><circle cx="30.8" cy="17.6" r="1.1" fill="currentColor" stroke="none"/><path stroke-width="1" d="M.6 19.6h38.8"/>'),
  libroAperto: SVG('<path d="M12 6.6C9.6 5 6.2 4.7 3 5.5v13c3.2-.8 6.6-.5 9 1.1 2.4-1.6 5.8-1.9 9-1.1v-13c-3.2-.8-6.6-.5-9 1.1zM12 6.6v13"/><path stroke-width="1.2" d="M5.5 9c1.6-.3 3.2-.2 4.5.4M5.5 12c1.6-.3 3.2-.2 4.5.4M14 9.4c1.3-.6 2.9-.7 4.5-.4M14 12.4c1.3-.6 2.9-.7 4.5-.4"/>'),
  libroChiuso: SVG('<path d="M6.5 3.5h11.5v15H6.5a2 2 0 0 0 0 4H18"/><path d="M6.5 3.5a2 2 0 0 0-2 2v15"/><path stroke-width="1.2" d="M9 7.5h6M9 10h6"/>'),
  cammina: SVG('<circle cx="13" cy="4" r="1.8"/><path d="M12.5 7.5l-2 6 3 3 1 4.5M10.5 13.5l-2.5 7M11.5 9l-3.5 2-1 3M12.5 8.5l2.5 3 3 1"/>'),
  pausa: SVG('<path d="M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3"/><path d="M3 12a1.5 1.5 0 0 1 3 0v2h12v-2a1.5 1.5 0 0 1 3 0v5H3z"/><path d="M5 17v2M19 17v2"/>'),
  clessidra: SVG('<path d="M6 3h12M6 21h12"/><path d="M7 3c0 4.5 4.2 6.2 4.2 9S7 16.5 7 21M17 3c0 4.5-4.2 6.2-4.2 9S17 16.5 17 21"/><path stroke-width="1.2" d="M9.2 18.6c.9-1.3 1.9-2 2.8-2s1.9.7 2.8 2zM9.8 7.2h4.4" fill="currentColor"/>'),
  chiave: SVG('<path stroke-width="3.2" d="M14.2 9.8L4.6 19.4"/><path stroke-width="3" d="M19.89 7.11A3.3 3.3 0 1 1 16.89 4.11"/>'),
  martello: SVG('<path stroke-width="2.8" d="M4.6 19.4l9.6-9.6"/><path d="M13.3 2.9l7.8 7.8-3.2 3.2-7.8-7.8z" fill="currentColor" stroke-width="1.2"/>'),
  auto: SVG('<g transform="matrix(-1 0 0 1 24 0)"><path d="M2.5 16.2v-2.6c0-.8.4-1.4 1.2-1.6l3.6-.9 3.3-3.4c.4-.4.9-.6 1.5-.6h6.4c.8 0 1.4.4 1.7 1.1l1.2 3.2c.1.3.1.6.1.9v3.9z"/><path stroke-width="1.3" d="M8.9 10.9l2.2-2.2c.2-.2.4-.3.7-.3h5.9c.4 0 .7.2.9.6l.9 1.9zM14.8 8.5v2.4"/><path stroke-width="1.3" d="M18.6 7.6h1.4"/><circle cx="7" cy="16.4" r="1.9" fill="currentColor"/><circle cx="17.2" cy="16.4" r="1.9" fill="currentColor"/></g>')
};
const iconaDi = a => { const g = gruppo(a.tipo), tn = tipoN(a.tipo); return g==="scorta" ? ICONE.baule : g==="treno" ? ICONE.fronte : tn==="Udt On" ? ICONE.udtOn : tn==="Udt Off" ? ICONE.udtOff : a.tipo==="Manovra" ? ICONE.loco : a.tipo==="Briefing" ? ICONE.libroAperto : a.tipo==="Debriefing" ? ICONE.libroChiuso : a.tipo==="Camminamento" ? ICONE.cammina : a.tipo==="Prova freno" ? ICONE.martello : (a.tipo==="Attesa" || a.tipo==="Sosta di servizio") ? ICONE.clessidra : a.tipo==="Accessorie" ? ICONE.chiave : g==="pausa" ? ICONE.pausa : g==="vettura" ? ICONE.vettura : g==="auto" ? ICONE.auto : ""; };
const durDef = t => (TIPI.find(x=>x[0]===tipoN(t))||[0,0,15])[2];
const $ = id => document.getElementById(id);
const icona = n => { const i = document.createElement("i"); i.className = "fi " + n; i.setAttribute("aria-hidden", "true"); return i; }; // (19/12) icone del sistema grafico
const pad = n => String(n).padStart(2,"0");
const hm = d => d ? pad(d.getHours())+":"+pad(d.getMinutes()) : "--:--";
const D = s => s ? new Date(String(s).replace(" ","T")) : null;
const mins = m => { m = Math.round(m); return m>=60 ? Math.floor(m/60)+"h "+pad(m%60)+"'" : m+"'"; };
const oggi = () => {const d=new Date();return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());};
const uid = () => Math.random().toString(36).slice(2,9);

// (Cesare 13/12) Scorta in cima alla lista per PPT e capotreno (PDB)
const tipiOrd = () => { const sc = typeof IMP !== "undefined" && senzaCond(IMP.ruolo); return sc ? ["Scorta"].concat(TIPI.map(x=>x[0]).filter(x=>x!=="Scorta")) : TIPI.map(x=>x[0]); };
const riempiTipi = () => { const v1 = $("fT").value, v2 = $("aT").value; $("fT").innerHTML = $("aT").innerHTML = tipiOrd().map(x=>`<option>${x}</option>`).join(""); if (v1) $("fT").value = v1; if (v2) $("aT").value = v2;
  if ($("qT")) { const v3 = $("qT").value; $("qT").innerHTML = tipiOrd().filter(x=>!RAPIDE.includes(x)).map(x=>`<option>${x}</option>`).join(""); if (v3) $("qT").value = v3; } };
$("fT").innerHTML = $("aT").innerHTML = TIPI.map(x=>`<option>${x[0]}</option>`).join("");
// (15/12, Cesare) niente località salvate nel codice (erano quelle di un'impresa): i suggerimenti di Da/A sono le località già scritte nei turni del telefono
function luoghiUsati(){ const v = new Set(); const add = x => { x = String(x||"").trim(); if (x) v.add(x); };
  try { (S && S.seq || []).forEach(a=>{ add(a.da); add(a.a); });
    for (let i = 0; i < localStorage.length && v.size < 300; i++) { const k = localStorage.key(i); if (!/^turno\.(v2|prog)\./.test(k)) continue;
      const t = JSON.parse(localStorage.getItem(k)||"null"); (t && (t.seq || t.attivita) || []).forEach(a=>{ add(a.da); add(a.a); }); } } catch(e) {}
  return [...v].sort((x, y)=>x.localeCompare(y, "it")); }

