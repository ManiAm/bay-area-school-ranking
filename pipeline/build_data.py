"""Join official source records by 14-digit CDS. No missing values are imputed."""
import argparse, csv, json, io, zipfile, collections, pathlib, re, math, sqlite3, hashlib
from datetime import date
import yaml, openpyxl
from sources import FILES,SOURCES
ROOT=pathlib.Path(__file__).resolve().parents[1]
COUNTIES={'Alameda','Contra Costa','Marin','Napa','San Francisco','San Mateo','Santa Clara','Solano','Sonoma'}
CATEGORIES={'academics':'Academic performance','readiness':'College & career readiness','safety':'Recorded discipline & attendance','graduation':'Graduation outcomes','teachers':'Teachers & resources'}
def num(v):
    try:
        n=float(str(v).strip().replace(',','')); return n if math.isfinite(n) else None
    except (ValueError,TypeError): return None
def count(v):
    n=num(v); return int(n) if n is not None and n>=0 and n.is_integer() else None
def pct(v):
    n=num(v); return n if n is not None and 0<=n<=100 else None
def div(n,d,m=100):
    return round(n/d*m,6) if n is not None and d is not None and d>0 else None
def tsv(path,encoding='cp1252'):
    with path.open(encoding=encoding,errors='replace',newline='') as f:
        yield from csv.DictReader(f,delimiter='\t')
def key(x):
    return ''.join(str(x.get(k,x.get(k.replace('Code',' Code'),''))).strip() for k in ('CountyCode','DistrictCode','SchoolCode'))
def sg(x):return x.get('ReportingCategory',x.get('Reporting Category'))
def level(x):return x.get('AggregateLevel',x.get('Aggregate Level'))
def academic_year(y):return f'20{y-1}-{y:02}'
def grade_bounds(s):
    if not s or s=='No Data' or s.endswith('Adult'):return None
    parts=s.split('-'); a,b=parts[0],parts[-1]
    def grade(z):return 0 if z in ('K','TK') else int(z) if z.isdigit() else None
    a,b=grade(a),grade(b);return (a,b) if a is not None and b is not None else None
def safe_url(s):
    if not s or s=='No Data':return None
    s=s.strip()
    if not re.match(r'^https?://',s,re.I):s='https://'+s
    return s if re.match(r'^https?://[^\s]+$',s,re.I) else None
def coords(lat,lon):
    lat,lon=num(lat),num(lon)
    return [lat,lon] if lat is not None and lon is not None and 36<lat<40 and -124<lon<-120 else None
def midpoint_percentiles(values,lower=False):
    pairs=sorted(values.items(),key=lambda x:x[1],reverse=lower); out={};n=len(pairs);i=0
    while i<n:
        j=i+1
        while j<n and pairs[j][1]==pairs[i][1]:j+=1
        score=50 if n==1 else 100*(i+j-1)/2/(n-1)
        for k,_ in pairs[i:j]:out[k]=score
        i=j
    return out
def rank_scores(values,low=False):
    pairs=sorted(values.items(),key=lambda x:(x[1] if low else -x[1],x[0]));out={};prev=None;rank=0
    for i,(k,v) in enumerate(pairs):
        if i==0 or v!=prev:rank=i+1
        out[k]=rank;prev=v
    return out

def main(cache,out):
    conf=yaml.safe_load((ROOT/'config/ranking.yaml').read_text()); schools={}
    for d in tsv(cache/'directory.txt','utf-8-sig'):
        bounds=grade_bounds(d['GSoffered'])
        if d['County'] not in COUNTIES or d['StatusType']!='Active' or not bounds or not (bounds[0]<=12 and bounds[1]>=9):continue
        if d['SOCType']=='ROC/ROP':continue
        code=d['CDSCode']; is_charter=d['Charter']=='Y'
        regular=d['EdOpsName']=='Traditional' and d['SOCType'] in {'High Schools (Public)','High Schools In 1 School Dist. (Public)'} and d['GSoffered']=='9-12' and d['Virtual']!='V'
        schools[code]={'id':code,'name':d['School'],'city':d['City'],'county':d['County'],'district':d['District'],'address':d['Street'],'zip':d['Zip'],'location':coords(d['Latitude'],d['Longitude']),'type':'Charter' if is_charter else 'Public','program':d['EdOpsName'],'gradeSpan':d['GSoffered'],'website':safe_url(d['WebSite']),'eligible':regular,'reason':None if regular else 'Different grade span or program type; not compared in the main ranking.','history':{},'metrics':{},'percentiles':{},'scores':{},'ranks':{}}
    public_ids=set(schools)
    # Private institutions are directory profiles, not public accountability comparisons.
    ps={}
    for r in openpyxl.load_workbook(cache/'private26.xlsx',read_only=True,data_only=True).active.iter_rows(min_row=7,values_only=True):
        if not isinstance(r[0],(float,int)) or r[1] not in COUNTIES:continue
        hs=sum(count(n) or 0 for n in r[13:17]);code=str(int(r[0])).zfill(14)
        if hs>=10:ps[code]=(hs,count(r[17]))
    for d in tsv(cache/'private-directory.txt','utf-8-sig'):
        code=d['CDS Code']
        if d['County'] not in COUNTIES or d['Status']!='Active' or code not in ps:continue
        hs,enr=ps[code]
        schools[code]={'id':code,'name':d['School'],'city':d['Street City'],'county':d['County'],'district':d['District'],'address':d['Street Address'],'zip':d['Street Zip'],'location':coords(d['Latitude'],d['Longitude']),'type':'Private','program':'Private school','gradeSpan':d['Low Grade']+'–'+d['High Grade'],'website':safe_url(d['Website']),'eligible':False,'reason':'Private school: comparable public accountability data unavailable.','history':{},'metrics':{'enrollment':enr,'high_school_enrollment':hs},'percentiles':{},'scores':{},'ranks':{}}
    def yr(x,y):return x['history'].setdefault(academic_year(y),{})
    for y in (24,25,26):
        year=academic_year(y)
        with zipfile.ZipFile(cache/f'caaspp{y}.zip') as z:
            with io.TextIOWrapper(z.open(z.namelist()[0]),encoding='cp1252',errors='replace',newline='') as f:
                for x in csv.DictReader(f,delimiter='^'):
                    code=x['County Code']+x['District Code']+x['School Code']
                    if code not in public_ids or x['Grade']!='11' or x['Student Group ID']!='1' or x['Test ID'] not in ('1','2'):continue
                    k='ela' if x['Test ID']=='1' else 'math'; h=yr(schools[code],y)
                    h[k]=pct(x.get('Percentage Proficient and Above',x.get('Percentage Standard Met and Above')))
                    h[k+'_tested']=count(x.get('Total Students Tested with Scores'))
                    h[k+'_participation']=div(count(x.get('Total Students Tested')),count(x.get('Total Students Enrolled')))
        for source,field in [('cci','cci')]+([('science','science')] if y>=25 else []):
            for x in tsv(cache/f'{source}{y}.txt','utf-8-sig'):
                code=x['cds']; 
                if code not in public_ids or x['rtype']!='S' or x['studentgroup']!='ALL':continue
                h=yr(schools[code],y); h[field]=pct(x['currstatus']);h[field+'_denom']=count(x['currdenom'])
                if y==26 and x.get('dass_flag','').strip().upper()=='Y':
                    schools[code]['eligible']=False;schools[code]['reason']='Dashboard Alternative School Status; separate accountability context.'
        for x in tsv(cache/f'grad{y}.txt'):
            code=key(x)
            if code not in public_ids or level(x)!='S' or sg(x)!='TA':continue
            h=yr(schools[code],y);h.update(graduation=pct(x.get('Regular HS Diploma Graduates (Rate)')),ag=pct(x.get("Met UC/CSU Grad Req's (Rate)")),dropout=pct(x.get('Dropout (Rate)')),cohort=count(x.get('CohortStudents')),graduates=count(x.get('Regular HS Diploma Graduates (Count)')))
            if y==26 and x.get('DASS','').strip().lower() in ('yes','y'):
                schools[code]['eligible']=False;schools[code]['reason']='Dashboard Alternative School Status; separate accountability context.'
        for x in tsv(cache/f'abs{y}.txt'):
            code=key(x)
            if code in public_ids and level(x)=='S' and sg(x)=='TA':
                h=yr(schools[code],y);h.update(absence=pct(x['ChronicAbsenteeismRate']),absent_count=count(x['ChronicAbsenteeismCount']),absent_denom=count(x['ChronicAbsenteeismEligibleCumulativeEnrollment']))
        for x in tsv(cache/f'suspension{y}.txt'):
            code=key(x)
            if code not in public_ids or level(x)!='S' or sg(x)!='TA':continue
            h=yr(schools[code],y);n=count(x['CumulativeEnrollment']);d=count(x['Suspension Count Illicit Drug-Related']);a=count(x['Suspension Count Violent Incident (Injury)']);b=count(x['Suspension Count Violent Incident (No Injury)']);v=a+b if a is not None and b is not None else None
            h.update(enrollment=n,drug_count=d,drug_rate=div(d,n),violence_count=v,violence_rate=div(v,n),weapon_count=count(x['Suspension Count Weapons Possession']),suspension=pct(x['Suspension Rate (Total)']))
    for x in tsv(cache/'staff26.txt'):
        code=key(x)
        if code not in public_ids or level(x)!='S':continue
        h=yr(schools[code],26);h.update(ratio=num(x['STU_TCH_RATIO']),census_enrollment=count(x['TOTAL_ENR_N']))
    for x in tsv(cache/'tamo25.txt'):
        code=key(x)
        if code in public_ids and level(x)=='S' and x['Teacher Experience Level']=='ALL' and x['Teacher Credential Level']=='ALL' and x['Subject Area']=='TA':
            h=yr(schools[code],25);h['credential']=pct(x['Clear FTE (percent)'])
    for x in tsv(cache/'college24.txt'):
        code=key(x)
        if code in public_ids and level(x)=='S' and sg(x)=='TA' and x['CompleterType']=='TA':
            h=yr(schools[code],24);h['college']=pct(x['College Going Rate - Total (12 Months)']);h['college_denom']=count(x['High School Completers'])
    for code in public_ids:
        s=schools[code];h=s['history'];m=s['metrics'];m.update(h.get('2025-26',{}))
        m['credential']=h.get('2024-25',{}).get('credential');m['college']=h.get('2023-24',{}).get('college')
        for k,raw in [('drug3','drug_count'),('violence3','violence_count')]:
            pairs=[(h.get(academic_year(y),{}).get(raw),h.get(academic_year(y),{}).get('enrollment')) for y in (24,25,26)]
            m[k]=div(sum(p[0] for p in pairs),sum(p[1] for p in pairs)) if all(p[0] is not None and p[1] is not None and p[1]>0 for p in pairs) else None
    # fixed peer population for each metric. All non-null scores take same weights.
    conf['categories']=CATEGORIES
    for k,md in conf['metrics'].items():
        v={s['id']:s['metrics'][k] for s in schools.values() if s['eligible'] and s['metrics'].get(k) is not None}
        for code,p in midpoint_percentiles(v,md['direction']=='low').items():schools[code]['percentiles'][k]=p
        for code,r in rank_scores(v,md['direction']=='low').items():schools[code]['ranks'][k]=r
    for s in schools.values():
        if not s['eligible']:continue
        for c in CATEGORIES:
            ks=[(k,d['weight']) for k,d in conf['metrics'].items() if d['category']==c]
            if all(k in s['percentiles'] for k,_ in ks):s['scores'][c]=sum(s['percentiles'][k]*w for k,w in ks)/sum(w for _,w in ks)
        if len(s['scores'])==len(CATEGORIES):
            s['scores']['overall']=sum(s['scores'][c]*w for c,w in conf['category_weights'].items())/100
        else:s['reason']='Missing required metrics: '+', '.join(d['label'] for k,d in conf['metrics'].items() if s['metrics'].get(k) is None)
    for c in [*CATEGORIES,'overall']:
        for code,r in rank_scores({s['id']:s['scores'][c] for s in schools.values() if c in s['scores']}).items():schools[code]['ranks'][c]=r
    # Ensure every schema key is explicit null for unavailable metrics.
    source_map={'math':'caaspp','ela':'caaspp','science':'science','cci':'cci','college':'college','absence':'abs','violence3':'suspension','drug3':'suspension','graduation':'grad','credential':'tamo','ratio':'staff','ag':'grad','dropout':'grad','drug_rate':'suspension','violence_rate':'suspension','suspension':'suspension','enrollment':'suspension'}
    for k,md in conf['metrics'].items():md['source']=source_map[k]
    for s in schools.values():
        for k in conf['metrics']:s['metrics'].setdefault(k,None)
    schools=list(schools.values());schools.sort(key=lambda s:(s['ranks'].get('overall',99999),s['name']))
    report={'schools':len(schools),'ranked':sum('overall' in s['scores'] for s in schools),'eligible':sum(s['eligible'] for s in schools),'mapped':sum(s['location'] is not None for s in schools),'types':dict(collections.Counter(s['type'] for s in schools)),'coverage':{k:sum(s['eligible'] and s['metrics'].get(k) is not None for s in schools) for k in conf['metrics']},'version':conf['version']}
    assert len({s['id'] for s in schools})==len(schools)
    assert all(s['id'].isdigit() and len(s['id'])==14 for s in schools)
    assert all(0<=v<=100 for s in schools for v in s['scores'].values())
    assert report['ranked']>100,report
    # Evidence snapshot provenance; checksum each downloaded input.
    snapshot={}
    for name,url in FILES.items():
        p=cache/name
        with p.open('rb') as f:sha=hashlib.file_digest(f,'sha256').hexdigest()
        snapshot[name]={'url':url,'bytes':p.stat().st_size,'sha256':sha}
    out.mkdir(parents=True,exist_ok=True)
    data={'asOf':'2026-12-16','baseYear':'2025-26','config':conf,'sources':SOURCES,'sourceFiles':snapshot,'summary':report,'schools':schools}
    (out/'schools.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    (out/'schools.geojson').write_text(json.dumps({'type':'FeatureCollection','features':[{'type':'Feature','geometry':{'type':'Point','coordinates':[s['location'][1],s['location'][0]]},'properties':{'id':s['id'],'name':s['name']}} for s in schools if s['location']]},ensure_ascii=False),encoding='utf-8')
    (out/'validation.json').write_text(json.dumps(report,indent=2))
    with (out/'rankings.csv').open('w',encoding='utf-8-sig',newline='') as f:
        fields=list(conf['metrics'])+['enrollment','ag','drug_rate','drug_count','violence_rate','suspension','dropout']
        header=['cds_code','school','city','county','type','grade_span','overall_rank','overall_score',*CATEGORIES,*fields,'status']
        w=csv.writer(f);w.writerow(header)
        for s in schools:w.writerow([s['id'],s['name'],s['city'],s['county'],s['type'],s['gradeSpan'],s['ranks'].get('overall'),s['scores'].get('overall'),*[s['scores'].get(c) for c in CATEGORIES],*[s['metrics'].get(k) for k in fields],s['reason'] or 'Ranked'])
    db=out.parent.parent/'.cache'/'schools.sqlite';db.parent.mkdir(exist_ok=True)
    with sqlite3.connect(db) as conn:
        conn.executescript('DROP TABLE IF EXISTS schools; DROP TABLE IF EXISTS metrics; CREATE TABLE schools (cds TEXT PRIMARY KEY, name TEXT, county TEXT, city TEXT, school_type TEXT, eligible INTEGER, latitude REAL, longitude REAL); CREATE TABLE metrics (cds TEXT, academic_year TEXT, metric TEXT, value REAL, PRIMARY KEY (cds, academic_year, metric));')
        for s in schools:
            conn.execute('INSERT INTO schools VALUES (?,?,?,?,?,?,?,?)',(s['id'],s['name'],s['county'],s['city'],s['type'],s['eligible'],*(s['location'] or [None,None])))
            for year,m in s['history'].items():
                conn.executemany('INSERT INTO metrics VALUES (?,?,?,?)',[(s['id'],year,k,v) for k,v in m.items()])
    print(json.dumps(report,indent=2))
    for s in schools[:10]:print(s['ranks'].get('overall'),s['name'],round(s['scores'].get('overall',0),2))
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--cache',default='.cache');p.add_argument('--out',default=str(ROOT/'public/data'));a=p.parse_args();main(pathlib.Path(a.cache),pathlib.Path(a.out))
