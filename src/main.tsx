import React,{useState,useEffect,useMemo,useCallback,useDeferredValue,useRef} from "react";
import {createRoot} from "react-dom/client";
import {Map as MapIcon, MapPinned, Search, SlidersHorizontal, ListOrdered, BookOpen, Download, X, Plus, Check, ArrowUpRight, ChevronDown, School as SchoolIcon, BarChart3, Scale, ShieldCheck, GraduationCap, Users, Library, Filter, Info, Layers, Menu, ExternalLink, MapPin, RotateCcw, TrendingUp, ChevronRight, Building2, MapPinCheck} from "lucide-react";
import type {School,Dataset,DisplayMetric,Metrics} from "./types";
import {colorFor,ranks,percentiles,overallScores,normalizedWeights,isNum,csvEscape} from "./rankings.js";
import SchoolMap from "./SchoolMap";
import "./style.css";

const CAT_ICONS:Record<string,React.ElementType>={academics:BookOpen,readiness:GraduationCap,safety:ShieldCheck,graduation:TrendingUp,teachers:Users};
const CAT_NAMES:Record<string,string>={academics:"Academics",readiness:"College & career",safety:"Discipline & attendance",graduation:"Graduation",teachers:"Teachers & resources"};
const SUPPLEMENT:Record<string,DisplayMetric>={
  drug_rate:{label:"Drug/alcohol suspensions (latest)",unit:"per 100",direction:"low",year:"2025-26",source:"suspension",category:"safety"},
  violence_rate:{label:"Violent suspensions (latest)",unit:"per 100",direction:"low",year:"2025-26",source:"suspension",category:"safety"},
  suspension:{label:"Overall suspension rate",unit:"%",direction:"low",year:"2025-26",source:"suspension",category:"safety"},
  ag:{label:"UC/CSU A–G completion",unit:"%",direction:"high",year:"2025-26",source:"grad",category:"readiness"},
  dropout:{label:"Dropout rate",unit:"%",direction:"low",year:"2025-26",source:"grad",category:"graduation"},
  enrollment:{label:"Cumulative enrollment",unit:"students",direction:"high",year:"2025-26",source:"suspension"}
};
const CATS=Object.keys(CAT_NAMES);
const fmt=(v:number|null|undefined,unit="",digits?:number)=>{
 if(!isNum(v))return "—";const n=v as number;
 let s=digits!=null?n.toFixed(digits):unit==="students"?n.toLocaleString("en-US",{maximumFractionDigits:1}):n.toLocaleString("en-US",{minimumFractionDigits:unit==="per 100"?2:1,maximumFractionDigits:unit==="per 100"?2:1});
 return s+(unit==="%"?"%":unit==="per 100"?" /100":"");
};
const groupLabel=(k:string)=>CAT_NAMES[k]||"Overall ranking";
function Chip({children,kind=""}:{children:React.ReactNode;kind?:string}){return <span className={"chip "+kind}>{children}</span>}
function Score({value,label,rank}:{value:number|undefined|null;label?:string;rank?:number}){return <div className="score-pill" style={{"--score-color":colorFor(value)} as React.CSSProperties}><span>{fmt(value,"",1)}</span>{rank!=null&&<small>#{rank}</small>}{label&&<small>{label}</small>}</div>}
function MetricOptions({defs}:{defs:Record<string,DisplayMetric>}){return <><optgroup label="Ranking categories">{Object.entries(defs).filter(([,d])=>d.score).map(([k,d])=><option value={k} key={k}>{d.label}</option>)}</optgroup><optgroup label="Individual metrics">{Object.entries(defs).filter(([,d])=>!d.score).map(([k,d])=><option value={k} key={k}>{d.label}</option>)}</optgroup></>}
function Modal({title,children,onClose,wide=false}:{title:string;children:React.ReactNode;onClose:()=>void;wide?:boolean}){
 useEffect(()=>{const h=(e:KeyboardEvent)=>{if(e.key==="Escape")onClose()};document.addEventListener("keydown",h);return()=>document.removeEventListener("keydown",h)},[onClose]);
 return <div className="modal-overlay" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><section className={"modal "+(wide?"wide":"")} role="dialog" aria-modal="true" aria-label={title}><header><h2>{title}</h2><button className="icon-button" aria-label="Close dialog" onClick={onClose}><X/></button></header>{children}</section></div>
}
function History({school}:{school:School}){
 const keys=[["math","Math proficiency","%"],["ela","English proficiency","%"],["science","Science points","points"],["cci","College/career prepared","%"],["graduation","Graduation","%"],["absence","Chronic absenteeism","%"],["drug_rate","Drug/alcohol suspensions","per 100"],["violence_rate","Violent suspensions","per 100"]];
 const [key,setKey]=useState("math");const [label,unit]=keys.find(k=>k[0]===key)?.slice(1)||["",""];
 const entries=Object.entries(school.history).sort(([a],[b])=>a.localeCompare(b)).filter(([,h])=>isNum(h[key])).map(([year,h])=>({year,value:h[key] as number}));
 const max=unit==="%"||unit==="points"?100:Math.max(1,...entries.map(x=>x.value))*1.15;
 return <div className="history">
 <div className="section-title"><h3>Historical performance</h3><select value={key} onChange={e=>setKey(e.target.value)} aria-label="Historical metric">{keys.map(([k,n])=><option value={k} key={k}>{n}</option>)}</select></div>
 {entries.length? <><div className="trend-chart">{entries.map(e=><div className="trend-column" key={e.year}><strong>{fmt(e.value,unit)}</strong><div className="trend-bar-bg"><div style={{height:Math.max(e.value/max*100,e.value===0?0:2)+"%"}}/></div><small>{e.year}</small></div>)}</div><p className="muted small">Different student cohorts, not individual student growth. {key==="science"?"Science points shown for 2024–25 onward only.":""}</p></>:<p className="empty-sub">No comparable historical records for {label.toLowerCase()}.</p>}
 </div>
}
function Detail({school,data,defs,onClose,compare,compareFull,toggleCompare,overall,overallRank}:{school:School;data:Dataset;defs:Record<string,DisplayMetric>;onClose:()=>void;compare:boolean;compareFull:boolean;toggleCompare:()=>void;overall:number|undefined;overallRank:number|undefined}){
 const [tab,setTab]=useState("overview");useEffect(()=>setTab("overview"),[school.id]);
 const schoolDirectory="https://sd.cde.ca.gov/schooldirectory/details?cdscode="+school.id;
 return <section className="detail-panel" aria-label={"Details for "+school.name}>
  <div className="detail-head"><div><div className="eyebrow">SCHOOL PROFILE</div><h2>{school.name}</h2><p><MapPin size={14}/> {school.city}, {school.county} County</p></div><button className="icon-button" aria-label="Close school details" onClick={onClose}><X size={21}/></button></div>
  <div className="detail-body">
   <div className="chips"><Chip>{school.type}</Chip><Chip>Grades {school.gradeSpan}</Chip>{school.eligible?<Chip kind="green">Comparable cohort</Chip>:<Chip>Separate profile</Chip>}</div>
   <div className="detail-overall"><div><span>Overall score</span><strong style={{color:colorFor(overall)}}>{fmt(overall,"",1)}</strong></div><div><span>Bay Area rank</span><strong>{overallRank?"#"+overallRank:"—"}</strong></div><div><span>Enrollment</span><strong>{fmt(school.metrics.enrollment,"students")}</strong></div></div>
   {school.reason&&<div className="notice"><Info size={16}/><span>{school.reason}</span></div>}
   <div className="detail-actions"><button className={compare?"secondary selected":"primary"} disabled={!compare&&compareFull} onClick={toggleCompare}>{compare?<Check size={16}/>:<Plus size={16}/>} {compare?"Added to compare":compareFull?"Compare limit reached":"Compare school"}</button><a href={schoolDirectory} target="_blank" rel="noreferrer">Official profile <ExternalLink size={14}/></a></div>
   <div className="detail-tabs" role="tablist">{["overview","metrics","history"].map(t=><button role="tab" aria-selected={tab===t} className={tab===t?"active":""} onClick={()=>setTab(t)} key={t}>{t[0].toUpperCase()+t.slice(1)}</button>)}</div>
   {tab==="overview"&&<>
    <h3>Performance by category</h3>
    {CATS.map(c=>{const value=school.scores[c];const Icon=CAT_ICONS[c];return <div className="category-row" key={c}><div><Icon size={17}/><span>{CAT_NAMES[c]}</span><strong>{fmt(value,"",1)}</strong><small>{school.ranks[c]?"#"+school.ranks[c]:"—"}</small></div><div className="score-track"><i style={{width:(value??0)+"%",background:colorFor(value)}}/></div></div>})}
    <h3 className="divider-title">Key reported metrics</h3>
    {[["math","Math proficiency","%"],["ela","English proficiency","%"],["graduation","Four-year graduation","%"],["drug_count","Drug/alcohol suspensions (2025–26)",""],["absence","Chronic absenteeism","%"],["cci","College/career prepared","%"]].map(([k,n,u])=><div className="metric-line" key={k}><span>{n}</span><strong>{fmt(school.metrics[k],u,k==="drug_count"?0:undefined)}</strong></div>)}
    <h3 className="divider-title">School information</h3><div className="info-lines"><p>{school.address||"Address unavailable"}{school.zip&&", "+school.city+" "+school.zip}</p><p>{school.district}</p><p className="muted small">CDS {school.id}</p>{school.website&&<a href={school.website} target="_blank" rel="noreferrer">School website <ExternalLink size={13}/></a>}</div>
   </>}
   {tab==="metrics"&&<>{CATS.map(c=><section className="metric-group" key={c}><h3>{CAT_NAMES[c]}</h3>{Object.entries(defs).filter(([,d])=>d.category===c&&!d.score).map(([k,d])=><div className="metric-line expanded" key={k}><div><span>{d.label}</span><small>{d.year} · {d.source&&data.sources[d.source]?<a href={data.sources[d.source][1]} target="_blank" rel="noreferrer">Source</a>:""}</small></div><strong>{fmt(school.metrics[k],d.unit)}</strong></div>)}</section>)}</>}
   {tab==="history"&&<History school={school}/>}
   <p className="disclosure">Scores are independent, not official government rankings. Reported suspensions measure disciplinary actions, not actual prevalence of drug use or violence.</p>
  </div>
 </section>
}
function Methodology({data}:{data:Dataset}){
 return <article className="methodology"><div className="method-intro"><div className="eyebrow">TRANSPARENT BY DESIGN</div><h1>How we rank schools</h1><p>Verified public records, fixed weights and no invented values. The ranking measures selected reported outcomes, not the complete quality of a school.</p></div><div className="method-grid">
  <section><h2>Ranking model, v{data.config.version}</h2>{Object.entries(data.config.category_weights).map(([c,w])=><div className="method-category" key={c}><h3>{CAT_NAMES[c]} <span>{w}%</span></h3>{Object.entries(data.config.metrics).filter(([,m])=>m.category===c).map(([k,m])=><div className="method-metric" key={k}><div>{m.label}<small>{m.year} · {m.direction==="low"?"Lower is better":"Higher is better"}</small></div><strong>{(m.weight*w/100).toFixed(0)}%</strong></div>)}</div>)}</section>
  <section><h2>Scope and safeguards</h2><ol className="method-list"><li><b>Directory scope.</b> Active public school programs offering high-school grades in nine counties, excluding ROC/ROP; private profiles joined to affidavits with at least 10 students in grades 9–12. Private programs with fewer reported high-school students are excluded. County is the administrative directory county; some charter program sites are outside that county. Public enrollment is cumulative; private enrollment is reported via affidavit.</li><li><b>Comparable cohort.</b> Traditional, non-fully-virtual public/charter schools offering grades 9–12; alternative/DASS and other grade configurations remain discoverable but unranked.</li><li><b>Normalize.</b> Each metric becomes a 0–100 percentile among eligible schools with data; ties get midpoint percentiles. Lower discipline, absence and ratio are preferred.</li><li><b>Combine.</b> Category scores are weighted metric percentiles. An overall score requires every category and required metric. Custom weights change scores but not the comparison cohort.</li><li><b>Data timing.</b> Most current measures are 2025–26. College enrollment is 2023–24 (12 months); teaching assignment status is 2024–25. Discipline scores pool 2023–24 through 2025–26 counts and enrollments. Three-year pooling requires all three years.</li><li><b>Interpret carefully.</b> CAASPP uses grade 11 tests; science uses Dashboard science points. Discipline is reported actions; not drug use prevalence or school safety itself. Ratios and credentials are not teaching quality. No student-level growth, parent reviews, or mental-health score is inferred. Enrollment is a size comparison, not a performance measure.</li></ol>
   <h2>Coverage audit</h2><div className="method-summary"><b>{data.summary.ranked}</b> of {data.summary.eligible} comparable schools have all required metrics. {data.summary.mapped} of {data.summary.schools} profiles have validated directory coordinates.</div>{Object.entries(data.summary.coverage).map(([k,n])=><div className="coverage-row" key={k}><span>{data.config.metrics[k].label}</span><b>{n}/{data.summary.eligible}</b></div>)}</section>
 </div><section className="sources-section"><h2>Original data sources</h2><div className="sources-grid">{Object.entries(data.sources).map(([k,v])=><a target="_blank" rel="noreferrer" href={v[1]} key={k}><span>{v[0]}</span><ExternalLink size={15}/></a>)}<a href="https://www.census.gov/geographies/mapping-files/time-series/geo/cartographic-boundary.html" target="_blank" rel="noreferrer"><span>US Census 2024 county boundaries (map fallback)</span><ExternalLink size={15}/></a></div><p className="muted">Data snapshot: December 16, 2026. Source URLs and SHA-256 checksums are included in the JSON data export. Map location indicates a school site, not its attendance boundary.</p></section></article>
}
function App(){
 const [data,setData]=useState<Dataset|null>(null),[error,setError]=useState("");
 useEffect(()=>{fetch(import.meta.env.BASE_URL+"data/schools.json").then(r=>{if(!r.ok)throw new Error("Could not load the data snapshot.");return r.json()}).then(setData).catch(e=>setError(String(e.message)))},[]);
 const [view,setView]=useState("Map"),[query,setQuery]=useState(""),[county,setCounty]=useState("All counties"),[city,setCity]=useState("All cities"),[type,setType]=useState("All types"),[program,setProgram]=useState("All programs"),[metric,setMetric]=useState("overall"),[showUnranked,setShowUnranked]=useState(true),[sort,setSort]=useState("best"),[filterMetric,setFilterMetric]=useState("overall"),[min,setMin]=useState(""),[max,setMax]=useState(""),[advanced,setAdvanced]=useState(false),[cluster,setCluster]=useState(true),[selected,setSelected]=useState<School|null>(null),[compareIds,setCompareIds]=useState<string[]>([]),[modal,setModal]=useState(""),[mobileFilters,setMobileFilters]=useState(false),[weights,setWeights]=useState<Record<string,number>>({academics:30,readiness:25,safety:20,graduation:15,teachers:10}),[draftWeights,setDraftWeights]=useState(weights),[rankingTab,setRankingTab]=useState<"schools"|"cities"|"counties">("schools");
 useEffect(()=>{if(data){setWeights({...data.config.category_weights});setDraftWeights({...data.config.category_weights})}},[data]);
 const dq=useDeferredValue(query);
 const schools=useMemo(()=>data?.schools||[],[data]);
 const defs=useMemo<Record<string,DisplayMetric>>(()=>({overall:{label:"Overall ranking",unit:"points",direction:"high",year:"Mixed releases",score:true},...Object.fromEntries(CATS.map(c=>[c,{label:CAT_NAMES[c],unit:"points",direction:"high",year:"Mixed releases",score:true}])),...data?.config.metrics,...SUPPLEMENT}),[data]);
 const overall=useMemo(()=>overallScores(schools,weights),[schools,weights]);
 const overallRanks=useMemo(()=>ranks([...overall]),[overall]);
 const raw=useMemo(()=>{
  const pairs=Object.entries(defs).filter(([,d])=>!d.score).map(([k,d])=>{const v=schools.filter(s=>s.eligible&&isNum(s.metrics[k])).map(s=>[s.id,s.metrics[k]] as [string,number]);return [k,{p:percentiles(v,d.direction==="low"),r:ranks(v,d.direction==="low")}]} );
  return Object.fromEntries(pairs) as Record<string,{p:Map<string,number>,r:Map<string,number>}>;
 },[defs,schools]);
 const valueAt=useCallback((s:School,k:string)=>k==="overall"?overall.get(s.id):defs[k]?.score?s.scores[k]:s.metrics[k],[overall,defs]);
 const scoreAt=useCallback((s:School,k:string)=>k==="overall"?overall.get(s.id):defs[k]?.score?s.scores[k]:raw[k]?.p.get(s.id),[overall,defs,raw]);
 const rankAt=useCallback((s:School,k:string)=>k==="overall"?overallRanks.get(s.id):defs[k]?.score?s.ranks[k]:raw[k]?.r.get(s.id),[overallRanks,defs,raw]);
 const mapScore=useCallback((s:School)=>scoreAt(s,metric),[scoreAt,metric]);
 const mapRank=useCallback((s:School)=>rankAt(s,metric),[rankAt,metric]);
 const list=useMemo(()=>{
  const q=dq.trim().toLowerCase(),terms=q.split(/\s+/).filter(Boolean);const low=min.trim()===""?null:Number(min),high=max.trim()===""?null:Number(max);
  return schools.filter(s=>{
   if(county!=="All counties"&&s.county!==county)return false;
   if(city!=="All cities"&&s.city!==city)return false;
   if(type!=="All types"&&s.type!==type)return false;
   if(program==="Comparable only"&&!s.eligible||program==="Other programs"&&s.eligible||program==="Traditional"&&s.program!=="Traditional")return false;
   if(!showUnranked&&rankAt(s,metric)==null)return false;
   if(terms.length&&!terms.every(t=>[s.name,s.city,s.county,s.district,s.zip,s.id].join(" ").toLowerCase().includes(t)))return false;
   const v=valueAt(s,filterMetric);
   if(low!==null&&(!isNum(v)||(v as number)<low)||high!==null&&(!isNum(v)||(v as number)>high))return false;
   return true;
  }).sort((a,b)=>{
    if(sort==="name")return a.name.localeCompare(b.name);if(sort==="enroll")return (b.metrics.enrollment??-1)-(a.metrics.enrollment??-1)||a.name.localeCompare(b.name);
    const ar=rankAt(a,metric),br=rankAt(b,metric);
    if(ar==null&&br==null)return a.name.localeCompare(b.name);
    if(ar==null)return 1;if(br==null)return -1;return (sort==="worst"?br-ar:ar-br)||a.name.localeCompare(b.name)
  });
 },[schools,dq,county,city,type,program,showUnranked,metric,filterMetric,min,max,sort,valueAt,rankAt]);
 const compared=schools.filter(s=>compareIds.includes(s.id));
 const toggleCompare=(id:string)=>setCompareIds(prev=>prev.includes(id)?prev.filter(x=>x!==id):prev.length>=4?prev:[...prev,id]);
 const reset=()=>{setQuery("");setCounty("All counties");setCity("All cities");setType("All types");setProgram("All programs");setMetric("overall");setShowUnranked(true);setMin("");setMax("");setFilterMetric("overall");setSort("best")};
 type AreaRow={name:string;county?:string;avgScore:number;medianScore:number;rankedCount:number;totalCount:number;topSchool:string;topScore:number;pct80:number};
 const areaRankings=useMemo(()=>{
  const group=(key:(s:School)=>string,extra?:(s:School)=>Record<string,string>)=>{
   const map=new Map<string,{scores:number[];total:number;topName:string;topScore:number;extra:Record<string,string>}>();
   for(const s of schools){
    const k=key(s);const sc=overall.get(s.id);
    let g=map.get(k);
    if(!g){g={scores:[],total:0,topName:"",topScore:-1,extra:extra?.(s)||{}};map.set(k,g)}
    g.total++;
    if(sc!=null){g.scores.push(sc);if(sc>g.topScore){g.topScore=sc;g.topName=s.name}}
   }
   const rows:AreaRow[]=[];
   for(const [name,g] of map){
    if(!g.scores.length)continue;
    const sorted=[...g.scores].sort((a,b)=>b-a);
    const avg=sorted.reduce((a,b)=>a+b,0)/sorted.length;
    const mid=sorted.length%2?sorted[Math.floor(sorted.length/2)]:(sorted[sorted.length/2-1]+sorted[sorted.length/2])/2;
    const p80i=Math.max(0,Math.ceil(sorted.length*0.2)-1);
    rows.push({name,avgScore:avg,medianScore:mid,rankedCount:g.scores.length,totalCount:g.total,topSchool:g.topName,topScore:g.topScore,pct80:sorted[p80i],...g.extra});
   }
   rows.sort((a,b)=>b.avgScore-a.avgScore);
   return rows;
  };
  return {
   counties:group(s=>s.county),
   cities:group(s=>s.city+"|"+s.county,s=>({county:s.county}))
  };
 },[schools,overall]);
 const importableData=()=>{
  if(!data)return;const rows=[["Bay Area rank","School","City","County","Type","Selected metric","Value","Overall score",...Object.values(data.config.metrics).map(m=>m.label+" ("+m.year+")")],...list.map(s=>[rankAt(s,metric),s.name,s.city,s.county,s.type,defs[metric].label,valueAt(s,metric),overall.get(s.id),...Object.keys(data.config.metrics).map(k=>s.metrics[k])])];const blob=new Blob(["\ufeff"+rows.map(r=>r.map(csvEscape).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"});
  const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="bay-area-high-schools-filtered.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
 };
 if(!data)return <div className="loading-screen"><MapPinned size={44}/><h1>Bay Area High School Explorer</h1><p>{error||"Loading official data snapshot…"}</p>{error&&<button onClick={()=>location.reload()}>Retry</button>}</div>;
 const custom=Object.entries(data.config.category_weights).some(([k,v])=>weights[k]!==v);
 const filteredRanked=list.filter(s=>rankAt(s,metric)!=null).length;
 const activeFilters=[query,county!=="All counties",city!=="All cities",type!=="All types",program!=="All programs",min,max,!showUnranked].filter(Boolean).length;
 const selectedScore=selected?overall.get(selected.id):undefined;
 return <div className="app-shell">
  <header className="topbar"><button className="brand" onClick={()=>{setView("Map");setSelected(null)}}><span className="brand-icon"><MapPinned size={25}/></span><span><b>Bay Area</b><strong>High School Explorer</strong></span></button>
   <nav className="main-nav">{[["Map",MapIcon],["Rankings",ListOrdered],["Methodology",BookOpen]].map(([name,I])=>{const Icon=I as React.ElementType;return <button key={name as string} className={view===name?"nav-active":""} onClick={()=>{setView(name as string);setSelected(null)}}><Icon size={17}/><span>{name as string}</span></button>})}</nav>
   <div className="top-actions"><span className="source-tag"><span/> 2025–26 data</span><button className="outline top-export" onClick={importableData}><Download size={17}/><span>Export CSV</span></button></div>
  </header>
  <section className="summary-bar"><div className="summary-title"><span>Discover schools</span><h1>Explore the Bay Area</h1></div><div className="summary-stats"><div><strong>{data.summary.types.Public}</strong><span>Public</span></div><div><strong>{data.summary.types.Charter}</strong><span>Charter</span></div><div><strong>{data.summary.types.Private}</strong><span>Private</span></div><div className="stat-divider"/><div><strong>{data.summary.ranked}<small>/{data.summary.eligible}</small></strong><span>Ranked</span></div><div><strong>9</strong><span>Counties</span></div></div></section>
  {view==="Methodology"?<Methodology data={data}/>:<>
   <div className="desktop-tools"><button className="mobile-filter-button outline" onClick={()=>setMobileFilters(v=>!v)}><Filter size={18}/> Filters {activeFilters?("("+activeFilters+")"):""}</button><div className="metric-select"><label htmlFor="rankMetric">Color & rank by</label><select id="rankMetric" value={metric} onChange={e=>setMetric(e.target.value)}><MetricOptions defs={defs}/></select></div><button className="outline weights-btn" onClick={()=>{setDraftWeights({...weights});setModal("weights")}}><SlidersHorizontal size={17}/> Custom weights {custom&&<span className="custom-dot"/>}</button><span className="toolbar-spacer"/><span className="toolbar-count">{list.length} {list.length===1?"result":"results"} · {filteredRanked} ranked for this metric</span><button className="outline compare-btn" disabled={!compareIds.length} onClick={()=>setModal("compare")}><Scale size={18}/> Compare {compareIds.length>0?"("+compareIds.length+")":""}</button></div>
   <main className={"workspace "+(view==="Rankings"?"table-view":"map-view")}>
    <aside className={"sidebar "+(mobileFilters?"mobile-open":"")+(view==="Rankings"?" sidebar-compact":"")} aria-label="Schools and filters">
     <div className="filter-panel">
      <div className="search-field"><Search size={19}/><input placeholder="School, city, ZIP, district…" aria-label="Search schools" value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button className="icon-button" aria-label="Clear search" onClick={()=>setQuery("")}><X size={16}/></button>}</div>
      <div className="filter-grid"><label>County<select value={county} onChange={e=>{setCounty(e.target.value);setCity("All cities")}}>{["All counties",...Array.from(new Set(schools.map(s=>s.county))).sort()].map(c=><option key={c}>{c}</option>)}</select></label><label>City<select value={city} onChange={e=>setCity(e.target.value)}>{["All cities",...Array.from(new Set((county==="All counties"?schools:schools.filter(s=>s.county===county)).map(s=>s.city))).sort()].map(c=><option key={c}>{c}</option>)}</select></label></div>
      <div className="filter-grid"><label>School type<select value={type} onChange={e=>setType(e.target.value)}>{["All types","Public","Charter","Private"].map(t=><option key={t}>{t}</option>)}</select></label><label>Program<select value={program} onChange={e=>setProgram(e.target.value)}>{["All programs","Comparable only","Other programs","Traditional"].map(p=><option key={p}>{p}</option>)}</select></label></div>
      <div className="filter-grid"><label>Order<select value={sort} onChange={e=>setSort(e.target.value)}><option value="best">Best ranked</option><option value="worst">Lowest ranked</option><option value="name">Name A–Z</option><option value="enroll">Enrollment</option></select></label></div>
      <div className="filter-footer"><label className="checkbox-label"><input type="checkbox" checked={showUnranked} onChange={e=>setShowUnranked(e.target.checked)}/> Show unranked</label><button className="text-button" onClick={reset}><RotateCcw size={14}/> Reset</button></div>
      <button className="advanced-button" onClick={()=>setAdvanced(!advanced)} aria-expanded={advanced}><SlidersHorizontal size={15}/> Advanced metric filter <ChevronDown size={16} className={advanced?"rotate":""}/></button>
      {advanced&&<div className="advanced-panel"><label>Metric<select value={filterMetric} onChange={e=>{setFilterMetric(e.target.value);setMin("");setMax("")}}><MetricOptions defs={defs}/></select></label><div className="filter-grid"><label>Minimum<input type="number" value={min} onChange={e=>setMin(e.target.value)} placeholder="Any" step="any"/></label><label>Maximum<input type="number" value={max} onChange={e=>setMax(e.target.value)} placeholder="Any" step="any"/></label></div><small>Filters use the reported value or selected score; missing data is not zero.</small></div>}
      <button className="mobile-done primary" onClick={()=>setMobileFilters(false)}>Show {list.length} schools</button>
     </div>
     {view!=="Rankings"&&<><div className="results-heading"><div><strong>{list.length} {list.length===1?"school":"schools"}</strong><span>{metric==="overall"?"Overall ranking":defs[metric].label}</span></div><span className="result-caption">{list.filter(s=>s.location).length} on map</span></div>
     <div className="school-list" tabIndex={0} aria-label="School search results">
      {list.length===0?<div className="empty-state"><Search size={25}/><h3>No matching schools</h3><p>Try changing your filters.</p><button className="outline" onClick={reset}>Reset filters</button></div>:list.map(s=>{
       const r=rankAt(s,metric),v=valueAt(s,metric),score=scoreAt(s,metric),checked=compareIds.includes(s.id);
       return <div className={"school-card "+(selected?.id===s.id?"school-active":"")} key={s.id}><button className="school-card-main" onClick={()=>setSelected(s)}><div className="school-card-score" style={{"--score-color":colorFor(score)} as React.CSSProperties}><strong>{r?"#"+r:"—"}</strong><small>{r?"rank":"unranked"}</small></div><div className="school-card-info"><h3>{s.name}</h3><p>{s.city} · {s.district} · {s.type}</p><div>{isNum(v)?<b>{fmt(v,defs[metric].unit,defs[metric].score?1:undefined)} {defs[metric].score?"pts":""}</b>:<span className="muted">Not available</span>}{!s.eligible&&<span className="subtle-tag">Separate profile</span>}</div></div></button><button className={"compare-add "+(checked?"checked":"")} aria-label={(checked?"Remove ":"Compare ")+s.name} title={checked?"Remove from compare":compareIds.length>=4?"Maximum four schools":"Add to compare"} disabled={!checked&&compareIds.length>=4} onClick={()=>toggleCompare(s.id)}>{checked?<Check size={17}/>:<Plus size={17}/>}</button></div>
      })}
     </div></>}
    </aside>
    <div className="visual-area">
     {view==="Map"?<SchoolMap schools={list} metric={metric} metricLabel={defs[metric].label} scoreOf={mapScore} rankOf={mapRank} onSelect={setSelected} selected={selected} cluster={cluster} setCluster={setCluster} visibleDistricts={county!=="All counties"||city!=="All cities"?Array.from(new Set(schools.filter(s=>(county==="All counties"||s.county===county)&&(city==="All cities"||s.city===city)).map(s=>s.district).filter(d=>!/Elementary|Office of Education|^SBE /.test(d)))):null} fitKey={(county==="All counties"?"":"c:"+county)+(city==="All cities"?"":"|t:"+city)}/>:<div className="rankings-area">
      <div className="table-heading">
       <div><h2>{rankingTab==="schools"?defs[metric].label:rankingTab==="cities"?"City Rankings":"County Rankings"}</h2><p>{rankingTab==="schools"?defs[metric].year+" · Bay Area peer ranks · click a school to see details":"Ranked by average overall score of comparable high schools"}</p></div>
       <button className="outline" onClick={importableData}><Download size={16}/> Export</button>
      </div>
      <div className="ranking-tabs" role="tablist">
       <button role="tab" aria-selected={rankingTab==="schools"} className={rankingTab==="schools"?"active":""} onClick={()=>setRankingTab("schools")}><SchoolIcon size={15}/> Schools</button>
       <button role="tab" aria-selected={rankingTab==="cities"} className={rankingTab==="cities"?"active":""} onClick={()=>setRankingTab("cities")}><Building2 size={15}/> Cities</button>
       <button role="tab" aria-selected={rankingTab==="counties"} className={rankingTab==="counties"?"active":""} onClick={()=>setRankingTab("counties")}><MapPinCheck size={15}/> Counties</button>
      </div>
      <div className="table-scroll">
      {rankingTab==="schools"?<table><thead><tr><th>Rank</th><th>School</th><th>County</th><th>Selected metric</th><th>Overall</th><th>Enrollment</th><th>Compare</th></tr></thead><tbody>{list.map(s=><tr key={s.id}><td><b>{rankAt(s,metric)?"#"+rankAt(s,metric):"—"}</b></td><td><button className="table-school" onClick={()=>setSelected(s)}>{s.name}<small>{s.city} · {s.type}</small></button></td><td>{s.county}</td><td><span className="colored-value" style={{color:colorFor(scoreAt(s,metric))}}>{fmt(valueAt(s,metric),defs[metric].unit)}</span></td><td>{fmt(overall.get(s.id))}</td><td>{fmt(s.metrics.enrollment,"students")}</td><td><button className="icon-button" aria-label={"Compare "+s.name} disabled={!compareIds.includes(s.id)&&compareIds.length>=4} onClick={()=>toggleCompare(s.id)}>{compareIds.includes(s.id)?<Check/>:<Plus/>}</button></td></tr>)}</tbody></table>
      :rankingTab==="cities"?<table className="area-ranking-table"><thead><tr><th>Rank</th><th>City</th><th>County</th><th className="num-col">Avg Score</th><th className="num-col">Median</th><th className="num-col">Top 20%</th><th className="num-col">Ranked</th><th className="num-col">Total</th><th>Best School</th></tr></thead><tbody>{areaRankings.cities.map((r,i)=><tr key={r.name}><td><b>#{i+1}</b></td><td className="area-name">{r.name.split("|")[0]}</td><td>{r.county}</td><td><span className="colored-value" style={{color:colorFor(r.avgScore)}}>{r.avgScore.toFixed(1)}</span></td><td><span className="colored-value" style={{color:colorFor(r.medianScore)}}>{r.medianScore.toFixed(1)}</span></td><td><span className="colored-value" style={{color:colorFor(r.pct80)}}>{r.pct80.toFixed(1)}</span></td><td>{r.rankedCount}</td><td>{r.totalCount}</td><td className="top-school-cell"><span>{r.topSchool}</span><small>{r.topScore.toFixed(1)} pts</small></td></tr>)}</tbody></table>
      :<table className="area-ranking-table"><thead><tr><th>Rank</th><th>County</th><th className="num-col">Avg Score</th><th className="num-col">Median</th><th className="num-col">Top 20%</th><th className="num-col">Ranked</th><th className="num-col">Total</th><th>Best School</th></tr></thead><tbody>{areaRankings.counties.map((r,i)=><tr key={r.name}><td><b>#{i+1}</b></td><td className="area-name">{r.name}</td><td><span className="colored-value" style={{color:colorFor(r.avgScore)}}>{r.avgScore.toFixed(1)}</span></td><td><span className="colored-value" style={{color:colorFor(r.medianScore)}}>{r.medianScore.toFixed(1)}</span></td><td><span className="colored-value" style={{color:colorFor(r.pct80)}}>{r.pct80.toFixed(1)}</span></td><td>{r.rankedCount}</td><td>{r.totalCount}</td><td className="top-school-cell"><span>{r.topSchool}</span><small>{r.topScore.toFixed(1)} pts</small></td></tr>)}</tbody></table>}
      </div>
     </div>}
     {selected&&<Detail key={selected.id} school={selected} data={data} defs={defs} onClose={()=>setSelected(null)} compare={compareIds.includes(selected.id)} compareFull={compareIds.length>=4} toggleCompare={()=>toggleCompare(selected.id)} overall={selectedScore} overallRank={overallRanks.get(selected.id)}/>}
    </div>
   </main>
   <footer className="app-footer"><span><span className="live-dot"/> CDE snapshot · Dec 16, 2026</span><span>Ranked scores are relative, not grades. <button onClick={()=>{setView("Methodology");setSelected(null)}}>View methodology</button></span></footer>
  </>}
  {modal==="weights"&&<Modal title="Customize ranking weights" onClose={()=>setModal("")}><div className="modal-body"><p className="muted">Adjust the importance of each category. We normalize the relative weights to 100%; all required category scores remain necessary.</p>{CATS.map(c=><div className="weight-control" key={c}><div><label htmlFor={"weight-"+c}>{CAT_NAMES[c]}</label><strong>{((normalizedWeights(draftWeights)?.[c]||0)*100).toFixed(1)}%</strong></div><input id={"weight-"+c} type="range" min="0" max="100" step="5" value={draftWeights[c]} onChange={e=>setDraftWeights(w=>({...w,[c]:Number(e.target.value)}))}/></div>)}<div className="modal-actions"><button className="outline" onClick={()=>setDraftWeights({...data.config.category_weights})}>Reset defaults</button><button className="primary" disabled={!normalizedWeights(draftWeights)} onClick={()=>{setWeights({...draftWeights});setMetric("overall");setModal("")}}>Apply weights</button></div></div></Modal>}
  {modal==="compare"&&<Modal title={"School comparison ("+compared.length+")"} wide onClose={()=>setModal("")}><div className="modal-body compare-modal"><p className="muted">Compare up to four schools. A dash means data is unavailable or the school is outside the comparable cohort.</p><div className="table-scroll"><table className="compare-table"><thead><tr><th>Metric</th>{compared.map(s=><th key={s.id}><span>{s.name}</span><small>{s.city} · {s.type}</small><button className="text-button" onClick={()=>toggleCompare(s.id)}><X size={13}/> Remove</button></th>)}</tr></thead><tbody><tr><th>Overall score</th>{compared.map(s=><td key={s.id}><Score value={overall.get(s.id)} rank={overallRanks.get(s.id)}/></td>)}</tr>{CATS.map(c=><tr key={c}><th>{CAT_NAMES[c]}</th>{compared.map(s=><td key={s.id}>{fmt(s.scores[c])}</td>)}</tr>)}{Object.entries(defs).filter(([,d])=>!d.score).map(([k,d])=><tr key={k}><th>{d.label}<small>{d.year}</small></th>{compared.map(s=><td key={s.id}>{fmt(s.metrics[k],d.unit)}</td>)}</tr>)}</tbody></table></div></div></Modal>}
 </div>
}
createRoot(document.getElementById("root")!).render(<App/>)
