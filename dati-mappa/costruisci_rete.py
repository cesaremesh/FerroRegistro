#!/usr/bin/env python3
"""Costruisce mappa/rete.json: rete ferroviaria stilizzata di Italia e Svizzera (dati OpenStreetMap, licenza ODbL).
Uso: python3 costruisci_rete.py filtrato.osm.pbf ../mappa/rete.json
L'ingresso è un estratto OSM già filtrato con osmium (vedi .github/workflows/mappa.yml).
Tiene: binari di linea (railway=rail/narrow_gauge; sidings e crossover solo per i percorsi; binari di scalo disegnati da vicino), stazioni, fermate, scali.
Uscita: grafo leggero (nodi = incroci/estremi, archi = tratte semplificate) per disegno, percorsi e km."""
import json, math, sys, datetime, osmium

Q = 2e-5                 # passo delle coordinate salvate (gradi): ~2 m
TOLL = 12.0              # semplificazione delle linee (metri)
SCARTA_SERVICE = set()                 # (19/12, Cesare) anche i binari degli scali (service=yard): classe +128, disegnati solo da vicino
SOLO_GRAFO = {"siding", "crossover"}   # binari di raccordo tra i binari di linea: servono ai percorsi, non si disegnano (classe +64)
NO_STAZ = {"subway", "light_rail", "monorail", "funicular", "tram"}

vie, staz = [], []
class H(osmium.SimpleHandler):
    def way(self, w):
        t = w.tags; r = t.get("railway")
        if r in ("rail", "narrow_gauge"):
            if t.get("service") in SCARTA_SERVICE: return
            try: pts = [(n.ref, n.lon, n.lat) for n in w.nodes]
            except osmium.InvalidLocationError: return
            if len(pts) < 2: return
            cls = {"main": 0, "branch": 1}.get(t.get("usage"), 2)
            if r == "narrow_gauge" or t.get("gauge", "1435") not in ("1435", "1435;1000", "1000;1435"): cls |= 4
            if t.get("electrified", "no") not in ("no", "rail"): cls |= 8   # rail = terza rotaia (metro): raro
            if t.get("highspeed") == "yes": cls |= 16
            if t.get("service") == "spur": cls |= 32
            if t.get("service") in SOLO_GRAFO: cls |= 64
            if t.get("service") == "yard": cls |= 128
            vie.append((pts, cls))
        elif r in ("station", "halt", "yard", "service_station") and t.get("station") not in NO_STAZ:
            try:
                ll = [(n.lon, n.lat) for n in w.nodes]
                staz.append((dict(t), sum(p[0] for p in ll) / len(ll), sum(p[1] for p in ll) / len(ll)))
            except osmium.InvalidLocationError: pass
    def node(self, n):
        t = n.tags; r = t.get("railway")
        if r in ("station", "halt", "yard", "service_station") and t.get("station") not in NO_STAZ:
            staz.append((dict(t), n.location.lon, n.location.lat))

H().apply_file(sys.argv[1], locations=True)
print("vie", len(vie), "stazioni grezze", len(staz))

# --- grafo: spezza le vie negli incroci (nodi usati da più vie) ---
uso = {}
for pts, _ in vie:
    for i, (ref, _, _) in enumerate(pts):
        uso[ref] = uso.get(ref, 0) + (2 if i in (0, len(pts) - 1) else 1)
archi = []
for pts, cls in vie:
    cur = [pts[0]]
    for p in pts[1:]:
        cur.append(p)
        if uso[p[0]] >= 2: archi.append([cur, cls]); cur = [p]
# unisci le catene attraverso nodi di grado 2 con la stessa classe
from collections import defaultdict
inc = defaultdict(list)
for i, a in enumerate(archi): inc[a[0][0][0]].append(i); inc[a[0][-1][0]].append(i)
vivo = [True] * len(archi)
for nodo in list(inc):
    L = [i for i in inc[nodo] if vivo[i]]
    if len(L) != 2 or L[0] == L[1]: continue
    a, b = archi[L[0]], archi[L[1]]
    if a[1] != b[1]: continue
    pa = a[0] if a[0][-1][0] == nodo else a[0][::-1]
    pb = b[0] if b[0][0][0] == nodo else b[0][::-1]
    a[0] = pa + pb[1:]; vivo[L[1]] = False
    altro = pb[-1][0]; inc[altro] = [L[0] if i == L[1] else i for i in inc[altro]]
    inc[nodo] = []
archi = [a for a, v in zip(archi, vivo) if v]

def m(lon, lat, lat0):  # metri locali
    return lon * 111320 * math.cos(math.radians(lat0)), lat * 110540
def dp(P):
    if len(P) < 3: return P
    lat0 = P[0][2]; M = [m(p[1], p[2], lat0) for p in P]; tieni = [False] * len(P); tieni[0] = tieni[-1] = True
    pila = [(0, len(P) - 1)]
    while pila:
        i, j = pila.pop(); (x1, y1), (x2, y2) = M[i], M[j]; dx, dy = x2 - x1, y2 - y1; d2 = dx * dx + dy * dy
        best, k = -1, -1
        for h in range(i + 1, j):
            x, y = M[h]
            if d2 == 0: d = math.hypot(x - x1, y - y1)
            else:
                t = max(0, min(1, ((x - x1) * dx + (y - y1) * dy) / d2)); d = math.hypot(x - x1 - t * dx, y - y1 - t * dy)
            if d > best: best, k = d, h
        if best > TOLL: tieni[k] = True; pila += [(i, k), (k, j)]
    return [p for p, t in zip(P, tieni) if t]
def lung(P):
    s = 0
    for a, b in zip(P, P[1:]):
        x1, y1 = m(a[1], a[2], a[2]); x2, y2 = m(b[1], b[2], a[2]); s += math.hypot(x2 - x1, y2 - y1)
    return s

nodi, idn = [], {}
def nid(p):
    if p[0] not in idn: idn[p[0]] = len(nodi); nodi.append((round(p[1] / Q), round(p[2] / Q)))
    return idn[p[0]]
out_archi = []; tot = 0
for P, cls in archi:
    if P[0][0] == P[-1][0] and len(P) < 4: continue
    L = lung(P); tot += L; S = dp(P)
    a, b = nid(S[0]), nid(S[-1]); x, y = nodi[a]; d = []
    for p in S[1:-1]:
        X, Y = round(p[1] / Q), round(p[2] / Q); d += [X - x, Y - y]; x, y = X, Y
    out_archi.append([a, b, cls, round(L)] + d)
print("nodi", len(nodi), "archi", len(out_archi), "km binari", round(tot / 1000))

# --- stazioni: con nome, doppioni (nodo + area con lo stesso nome) tolti ---
TIPO = {"station": 0, "halt": 1, "yard": 2, "service_station": 3}
viste = {}; out_st = []
for t, lon, lat in staz:
    nome = t.get("name") or t.get("name:it") or t.get("short_name")
    if not nome: continue
    tipo = TIPO[t["railway"]]
    if tipo == 0 and (t.get("railway:traffic_mode") == "freight" or t.get("usage") == "freight"): tipo = 4  # stazione merci
    chiave = nome.lower(); X, Y = round(lon / Q), round(lat / Q)
    if any(abs(X - x) < 2500 and abs(Y - y) < 2500 for x, y in viste.get(chiave, [])): continue  # entro ~5 km
    viste.setdefault(chiave, []).append((X, Y))
    alias = [v for v in dict.fromkeys([t.get("name:it"), t.get("short_name"), t.get("alt_name"), t.get("name:de")]) if v and v != nome]
    out_st.append([nome, X, Y, tipo] + (["|".join(alias)] if alias else []))
out_st.sort(key=lambda s: s[0])
print("stazioni", len(out_st))

flat = []; x = y = 0
for X, Y in nodi: flat += [X - x, Y - y]; x, y = X, Y
ris = {"v": 1, "q": Q, "data": datetime.date.today().isoformat(),
       "fonte": "© OpenStreetMap contributors (ODbL)",
       "nodi": flat, "archi": out_archi, "stazioni": out_st}
json.dump(ris, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
import os; print("rete.json", round(os.path.getsize(sys.argv[2]) / 1e6, 2), "MB")
