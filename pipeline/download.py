import argparse, concurrent.futures, urllib.request, pathlib, shutil, time
from sources import FILES
def get(item, dest, refresh):
    name,url=item; out=dest/name
    if out.exists() and not refresh: return name
    tmp=out.with_suffix(out.suffix+'.part')
    for attempt in range(3):
        try:
            req=urllib.request.Request(url,headers={"User-Agent":"BayAreaSchoolExplorer/1.0 (public education data research)"})
            with urllib.request.urlopen(req, timeout=180) as r, tmp.open('wb') as f:
                shutil.copyfileobj(r,f)
            with tmp.open('rb') as f: prefix=f.read(64).lstrip().lower()
            if tmp.stat().st_size<100 or prefix.startswith((b'<!doctype html',b'<html')):
                raise ValueError("not a valid data file")
            tmp.replace(out); print('Downloaded',name,flush=True); return name
        except Exception:
            tmp.unlink(missing_ok=True)
            if attempt==2: raise
            time.sleep(2**attempt)
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument('--cache',default='.cache');p.add_argument('--refresh',action='store_true');args=p.parse_args()
    dest=pathlib.Path(args.cache);dest.mkdir(parents=True,exist_ok=True)
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
        list(pool.map(lambda x:get(x,dest,args.refresh),FILES.items()))
