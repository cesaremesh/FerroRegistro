#!/usr/bin/env python3
"""Costruisce mappa/contorni.json (terra di Italia, Svizzera e paesi vicini, laghi grandi) dai dati Overture Maps
(divisions e base/water, derivati da OpenStreetMap, licenza ODbL), letti direttamente dal bucket pubblico S3.
Uso: pip install pyarrow shapely; python3 costruisci_contorni.py ../mappa/contorni.json
Si rifà di rado: confini e laghi non cambiano."""
import sys
import pyarrow.fs as fs, pyarrow.dataset as ds, pyarrow.compute as pc, pyarrow.parquet as pq, time
s=fs.S3FileSystem(anonymous=True,region='us-west-2'); R='overturemaps-us-west-2/release/2026-12-16.0/'
X0,X1,Y0,Y1=5.9,18.6,35.4,47.9
bb=(pc.field('bbox','xmin')<X1)&(pc.field('bbox','xmax')>X0)&(pc.field('bbox','ymin')<Y1)&(pc.field('bbox','ymax')>Y0)
t0=time.time()
d=ds.dataset(R+'theme=divisions/type=division_area',filesystem=s,format='parquet')
t=d.to_table(columns={'country':pc.field('country'),'subtype':pc.field('subtype'),'class':pc.field('class'),'name':pc.field('names','primary'),'geometry':pc.field('geometry')},filter=bb&(pc.field('subtype')=='country'))
pq.write_table(t,'/tmp/paesi.parquet'); print(t.num_rows, t.column('country').to_pylist(), t.column('class').to_pylist(), time.time()-t0)
d=ds.dataset(R+'theme=base/type=water',filesystem=s,format='parquet')
t=d.to_table(columns={'subtype':pc.field('subtype'),'class':pc.field('class'),'name':pc.field('names','primary'),'geometry':pc.field('geometry'),'xmin':pc.field('bbox','xmin'),'xmax':pc.field('bbox','xmax'),'ymin':pc.field('bbox','ymin'),'ymax':pc.field('bbox','ymax')},
  filter=bb&(pc.field('subtype')=='lake')&((pc.field('bbox','xmax')-pc.field('bbox','xmin'))>0.03))
pq.write_table(t,'/tmp/laghi.parquet'); print(t.num_rows, time.time()-t0)

import pyarrow.parquet as pq, shapely, json
from shapely.geometry import box
Q=2e-5; B=box(5.0,35.0,19.5,48.3)
def enc(g, tol, buchi=True):
    g=g.intersection(B).simplify(tol, preserve_topology=True); out=[]
    polys = g.geoms if hasattr(g,'geoms') else [g]
    for p in polys:
        if p.geom_type!='Polygon' or p.area < tol*tol*20: continue
        for r in [p.exterior]+(list(p.interiors) if buchi else []):
            c=list(r.coords)
            if len(c)<4: continue
            fl=[];x=y=0
            for X,Y in c[:-1]:
                X,Y=round(X/Q),round(Y/Q); fl+=[X-x,Y-y]; x,y=X,Y
            out.append(fl)
    return out
t=pq.read_table('/tmp/paesi.parquet').to_pylist()
terra=[]; confini=[]
from shapely.ops import unary_union
ic=unary_union([shapely.from_wkb(r['geometry']) for r in t if r['class']=='land' and r['country'] in ('IT','CH','SM','VA','LI')]).buffer(0.05)
for r in t:
    if r['class']!='land': continue
    g=shapely.from_wkb(r['geometry'])
    terra += enc(g, 0.004)
    if r['country'] in ('IT','CH','SM','VA','LI'): pass
L=pq.read_table('/tmp/laghi.parquet').to_pylist(); laghi=[]
for r in L:
    g=shapely.from_wkb(r['geometry'])
    if g.area < 0.0008 or not g.intersects(ic): continue  # ~6 km²
    laghi += enc(g, 0.0015, False)
print(len(terra), sum(len(a) for a in terra)//2, len(laghi), sum(len(a) for a in laghi)//2)
json.dump({"q":Q,"terra":terra,"laghi":laghi},open(sys.argv[1] if len(sys.argv) > 1 else "contorni.json", "w"),separators=(',',':'))
import os; print(os.path.getsize(sys.argv[1] if len(sys.argv) > 1 else 'contorni.json'))
