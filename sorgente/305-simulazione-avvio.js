/* (22/12, Cesare) SIMULAZIONE: provare l'app col passare del tempo e del GPS, senza toccare i dati veri. Sta prima di tutto il resto.
   Lo stato vive in sessionStorage ("fr.sim"): {k: turno, t: ora finta, r: ora vera di quando è stata fissata t, v: velocità, pausa, rit: ritardo del treno in minuti,
   gps: "acceso"|"spento"|"segnale", set: chiavi cambiate, del: chiavi tolte}. Mentre c'è, tre cose sono finte:
   localStorage (legge i dati veri, scrive solo nella copia), Date (orologio finto), frSim.geo (posizione finta: l'app non legge mai il GPS vero).
   Uscendo, o chiudendo l'app, la copia sparisce: i dati veri non sono mai stati scritti. */
(function(){
  const oraVera = window.frOraVera = Date.now.bind(Date), CH = "fr.sim"; window.frSim = null;
  window.frSimAvvia = o => { sessionStorage.setItem(CH, JSON.stringify(Object.assign({r:oraVera(), v:1, pausa:false, rit:0, gps:"acceso", set:{}, del:[]}, o))); history.replaceState(null, "", location.pathname + location.search + "#turno"); location.reload(); };
  let st = null; try { st = JSON.parse(sessionStorage.getItem(CH) || "null"); } catch(e) {} if (!st || !st.k || !isFinite(st.t)) return;
  const DV = Date, vero = window.localStorage, set = new Map(Object.entries(st.set || {})), del = new Set(st.del || []);
  const ora = () => st.pausa ? st.t : st.t + (oraVera() - st.r)*st.v, tieni = () => { st.set = Object.fromEntries(set); st.del = [...del]; sessionStorage.setItem(CH, JSON.stringify(st)); };
  let ks = null; const chiavi = () => { if (ks) return ks; const v = new Set(set.keys()); for (let i = 0; i < vero.length; i++) { const k = vero.key(i); if (!del.has(k)) v.add(k); } return ks = [...v]; };
  const finto = { getItem: k => { k = String(k); return set.has(k) ? set.get(k) : del.has(k) ? null : vero.getItem(k); },
    setItem: (k, v) => { k = String(k); const c = set.has(k), p = set.get(k); set.set(k, String(v)); try { tieni(); } catch(e) { if (c) set.set(k, p); else set.delete(k); throw e; } del.delete(k); if (!c) ks = null; },
    removeItem: k => { k = String(k); set.delete(k); del.add(k); ks = null; tieni(); }, key: i => chiavi()[i] ?? null, clear: () => { chiavi().forEach(k=>del.add(k)); set.clear(); ks = null; tieni(); }, get length(){ return chiavi().length; } };
  try { Object.defineProperty(window, "localStorage", {configurable:true, get:()=>finto}); } catch(e) {}
  if (window.localStorage !== finto) { sessionStorage.removeItem(CH); return; } /* copia non possibile: niente simulazione, i dati veri non si toccano */
  window.Date = class Date extends DV { constructor(...a){ if (a.length) super(...a); else super(ora()); } static now(){ return Math.round(ora()); } };
  /* posizione finta: la dà la pagina (frSimPos), qui solo il comportamento del telefono */
  const leggi = (ok, no) => { const err = (code, message) => { if (no) no({code, message, PERMISSION_DENIED:1, POSITION_UNAVAILABLE:2, TIMEOUT:3}); };
    if (st.gps === "spento") return err(2, "GPS spento"); const p = st.gps === "acceso" && window.frSimPos ? window.frSimPos() : null; if (!p) return err(3, "Segnale assente");
    ok({coords:{latitude:p.lat, longitude:p.lon, accuracy:p.acc || 12, altitude:null, altitudeAccuracy:null, heading:null, speed:null}, timestamp:Math.round(ora())}); };
  const geo = { getCurrentPosition: (ok, no) => { setTimeout(()=>leggi(ok, no), 400); }, watchPosition: (ok, no) => { setTimeout(()=>leggi(ok, no), 300); return setInterval(()=>leggi(ok, no), 1000); }, clearWatch: id => clearInterval(id) };
  window.frSim = { geo, get k(){ return st.k; }, get v(){ return st.v; }, get pausa(){ return st.pausa; }, get rit(){ return st.rit; }, get gps(){ return st.gps; }, ora,
    cambia: o => { st.t = ora(); st.r = oraVera(); Object.assign(st, o); tieni(); },
    vai: t => { st.t = t; st.r = oraVera(); tieni(); },
    esci: () => { sessionStorage.removeItem(CH); history.replaceState(null, "", location.pathname + location.search + "#turno"); location.reload(); } };
})();
