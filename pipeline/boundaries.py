"""Extract 9 county boundary polygons from the US Census 2024 1:500k shapefile."""
import json,struct,zipfile,pathlib,urllib.request,argparse
URL="https://www2.census.gov/geo/tiger/GENZ2024/shp/cb_2024_us_county_500k.zip"
COUNTIES={'001','013','041','055','075','081','085','095','097'}
def build(source,out):
    with zipfile.ZipFile(source) as z:
        db=z.read(next(n for n in z.namelist() if n.endswith('.dbf')))
        shp=z.read(next(n for n in z.namelist() if n.endswith('.shp')))
    n,header,record=struct.unpack_from('<IHH',db,4)
    fields=[];pos=32;offset=1
    while db[pos]!=13:
        name=db[pos:pos+11].split(b'\0')[0].decode();length=db[pos+16];fields.append((name,offset,length));offset+=length;pos+=32
    records=[]; pos=100
    while pos<len(shp):
        _,ln=struct.unpack_from('>II',shp,pos); start=pos+8;end=start+ln*2
        records.append(shp[start:end]);pos=end
    fs=[]
    for i in range(n):
        rec=db[header+i*record:header+(i+1)*record]
        data={k:rec[o:o+l].decode('latin1').strip() for k,o,l in fields}
        if data.get('STATEFP')!='06' or data.get('COUNTYFP') not in COUNTIES:continue
        s=records[i]; typ=struct.unpack_from('<i',s)[0];assert typ in [5,15,25]
        parts,points=struct.unpack_from('<ii',s,36)
        starts=list(struct.unpack_from('<'+'i'*parts,s,44))+[points]
        ps=[list(struct.unpack_from('<dd',s,44+4*parts+16*j)) for j in range(points)]
        polys=[]
        for a,b in zip(starts,starts[1:]):
            ring=[[round(p[0],5),round(p[1],5)] for p in ps[a:b]]
            area=sum(p[0]*q[1]-q[0]*p[1] for p,q in zip(ring,ring[1:]))
            if area<0 or not polys:polys.append([ring])
            else:polys[-1].append(ring)
        fs.append({'type':'Feature','properties':{'name':data['NAME']},'geometry':{'type':'MultiPolygon','coordinates':polys}})
    assert len(fs)==9
    pathlib.Path(out).write_text(json.dumps({'type':'FeatureCollection','features':fs,'source':URL},separators=(',',':')))
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--cache',default='.cache/counties.zip');p.add_argument('--out',default='public/data/counties.geojson');a=p.parse_args();f=pathlib.Path(a.cache)
    if not f.exists():f.parent.mkdir(parents=True,exist_ok=True);urllib.request.urlretrieve(URL,f)
    build(f,a.out)
