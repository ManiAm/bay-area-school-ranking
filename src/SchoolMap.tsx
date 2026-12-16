import React,{useEffect,useRef,useState} from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import {LocateFixed, Layers, MapPin, Maximize2} from "lucide-react";
import type {School} from "./types";
import {colorFor,colorBands} from "./rankings.js";

const DISTRICT_PALETTE=[
 "#4a90d9","#5bae6e","#d97b4a","#9b59b6","#2e8b8b","#d94e7a",
 "#7c8f3e","#c0763c","#5b6abf","#c7a62c","#8b4a8b","#3c8fa0",
 "#bf5b5b","#4a7a2e","#b07348","#6e5bbf","#2eab8b","#c74e4e"
];
function districtColor(name:string){
 let h=0;for(let i=0;i<name.length;i++)h=((h<<5)-h+name.charCodeAt(i))|0;
 return DISTRICT_PALETTE[((h%DISTRICT_PALETTE.length)+DISTRICT_PALETTE.length)%DISTRICT_PALETTE.length];
}

type Props={schools:School[];metric:string;metricLabel:string;scoreOf:(s:School)=>number|null|undefined;rankOf:(s:School)=>number|undefined;onSelect:(s:School)=>void;selected:School|null;cluster:boolean;setCluster:(b:boolean)=>void;visibleDistricts:string[]|null;fitKey:string};
const initialBounds:L.LatLngBoundsExpression=[[36.92,-123.26],[38.83,-121.16]];
export default function SchoolMap({schools,metric,metricLabel,scoreOf,rankOf,onSelect,selected,cluster,setCluster,visibleDistricts,fitKey}:Props){
 const el=useRef<HTMLDivElement>(null), map=useRef<L.Map|null>(null), markers=useRef<L.LayerGroup|null>(null);
 const districtLayer=useRef<L.LayerGroup|null>(null), districtData=useRef<any>(null);
 const selectedRef=useRef<School|null>(selected), callbacks=useRef(onSelect);callbacks.current=onSelect;selectedRef.current=selected;
 const [tileWarning,setTileWarning]=useState(false);
 useEffect(()=>{
  if(!el.current)return;
  let canceled=false;
  const m=L.map(el.current,{zoomControl:false,scrollWheelZoom:true,touchZoom:true,preferCanvas:true,minZoom:6,maxZoom:18,wheelDebounceTime:25,wheelPxPerZoomLevel:75,zoomSnap:.25,zoomDelta:.75, attributionControl:true}).fitBounds(initialBounds,{padding:[22,22]});
  map.current=m;
  m.createPane("countyFallback");m.getPane("countyFallback")!.style.zIndex="150";
  m.createPane("districts");m.getPane("districts")!.style.zIndex="250";
  fetch(import.meta.env.BASE_URL+"data/counties.geojson").then(r=>r.json()).then(d=>{
   if(canceled)return;L.geoJSON(d,{pane:"countyFallback",interactive:false,style:{fillColor:"#e3eadd",fillOpacity:1,color:"#a5b8b2",weight:1.1}}).addTo(m);
   L.geoJSON(d).eachLayer((layer:any)=>{const name=layer.feature?.properties?.name;if(!name)return;
    L.marker(layer.getBounds().getCenter(),{pane:"countyFallback",interactive:false,icon:L.divIcon({className:"county-label",html:name,iconSize:[90,15],iconAnchor:[45,7]})}).addTo(m);
   });
  }).catch(()=>{});
  fetch(import.meta.env.BASE_URL+"data/districts.geojson").then(r=>r.json()).then(d=>{
   if(canceled)return;districtData.current=d;
  }).catch(()=>{});
  let errors=0, loaded=0;
  const tiles=L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',keepBuffer:4,updateWhenIdle:true});
  tiles.on("tileerror",()=>{errors++;if(errors>=5&&loaded===0&&!canceled)setTileWarning(true)});
  tiles.on("tileload",()=>{loaded++;if(!canceled)setTileWarning(false)});
  tiles.addTo(m);
  L.control.zoom({position:"bottomright"}).addTo(m);
  L.control.scale({position:"bottomleft",imperial:true,metric:false}).addTo(m);
  const resize=new ResizeObserver(()=>m.invalidateSize({pan:false}));resize.observe(el.current);
  return()=>{canceled=true;resize.disconnect();m.remove();map.current=null};
 },[]);

 // Show district boundaries when a county or city is selected.
 const districtKey=visibleDistricts?visibleDistricts.slice().sort().join("|"):"";
 const prevDistrictKey=useRef(districtKey);
 useEffect(()=>{
  const m=map.current;if(!m)return;
  if(prevDistrictKey.current===districtKey&&districtLayer.current)return;
  prevDistrictKey.current=districtKey;
  if(districtLayer.current){m.removeLayer(districtLayer.current);districtLayer.current=null}
  if(!visibleDistricts||!visibleDistricts.length)return;
  const render=()=>{
   const data=districtData.current;if(!data||!m)return;
   if(districtLayer.current){m.removeLayer(districtLayer.current);districtLayer.current=null}
   const names=new Set(visibleDistricts);
   const filtered={...data,features:data.features.filter((f:any)=>names.has(f.properties?.name))};
   if(!filtered.features.length)return;
   const lg=L.layerGroup();
   const count=filtered.features.length;
   const isMany=count>12;
   L.geoJSON(filtered,{pane:"districts",style:(f)=>({
    fillColor:districtColor(f?.properties?.name||""),fillOpacity:isMany?0.18:0.28,
    color:districtColor(f?.properties?.name||""),weight:isMany?2:3,
    opacity:0.85
   }),onEachFeature:(f,layer)=>{
    const name=f.properties?.name;if(!name)return;
    layer.bindTooltip(name,{sticky:true,className:"district-tooltip",direction:"center"});
    const bounds=(layer as any).getBounds?.();
    if(bounds){
     L.marker(bounds.getCenter(),{pane:"districts",interactive:false,
      icon:L.divIcon({className:"district-label"+(isMany?" district-label-sm":""),html:name,iconSize:[isMany?120:170,20],iconAnchor:[isMany?60:85,10]})
     }).addTo(lg);
    }
   }}).addTo(lg);
   lg.addTo(m);districtLayer.current=lg;
  };
  if(districtData.current)render();
  else{const t=setInterval(()=>{if(districtData.current){clearInterval(t);render()}},120);
   return()=>clearInterval(t)}
 },[districtKey,visibleDistricts]);

 useEffect(()=>{
  const m=map.current;if(!m)return;
  if(markers.current){m.removeLayer(markers.current);markers.current=null}
  const layer=cluster?L.markerClusterGroup({maxClusterRadius:43,disableClusteringAtZoom:13,showCoverageOnHover:false,spiderfyOnMaxZoom:true,chunkedLoading:true,chunkInterval:70,chunkDelay:16,iconCreateFunction:(c)=>{
   const children=c.getAllChildMarkers();const scores=children.map((ch:any)=>ch.options.schoolScore).filter((v:any)=>typeof v==="number");
   const mid=scores.length?scores.sort((a:number,b:number)=>a-b)[Math.floor(scores.length/2)]:null;
   const n=children.length;return L.divIcon({className:"cluster-shell",html:'<span style="--marker-color:'+colorFor(mid)+'">'+n+'</span>',iconSize:[39,39]})
  }}):L.layerGroup();
  markers.current=layer;
  const list:L.Marker[]=[];
  for(const s of schools){if(!s.location)continue;const score=scoreOf(s),rank=rankOf(s);const color=colorFor(score);const isSelected=s.id===selectedRef.current?.id;
   const icon=L.divIcon({className:"school-map-marker"+(isSelected?" selected-marker":""),iconSize:[34,34],iconAnchor:[17,17],html:'<div class="marker-dot" style="--marker-color:'+color+'"><span>'+(rank??"·")+'</span></div>'});
   const marker=L.marker(s.location,{icon,title:s.name+(rank?" • rank "+rank:" • unranked"),alt:s.name,riseOnHover:true,keyboard:true,schoolScore:score} as L.MarkerOptions);
   const tip=document.createElement("div");tip.className="map-tooltip";const b=document.createElement("strong");b.textContent=s.name;tip.appendChild(b);const sub=document.createElement("span");sub.textContent=(rank?"#"+rank+" · ":"")+s.city+" · "+s.district+" · "+(score==null?"No score":score.toFixed(1)+" points");tip.appendChild(sub);marker.bindTooltip(tip,{direction:"top",offset:[0,-13],opacity:1});
   marker.on("click",()=>callbacks.current(s));list.push(marker);
  }
  if(cluster)(layer as L.MarkerClusterGroup).addLayers(list);else list.forEach(x=>layer.addLayer(x));layer.addTo(m);
  return()=>{if(map.current&&markers.current===layer){map.current.removeLayer(layer);markers.current=null}}
 },[schools,metric,scoreOf,rankOf,cluster]);
 const prevFitKey=useRef(fitKey);
 useEffect(()=>{
  const m=map.current;if(!m)return;
  if(prevFitKey.current===fitKey)return;
  prevFitKey.current=fitKey;
  if(fitKey===""){m.fitBounds(initialBounds,{padding:[22,22],animate:true,duration:.5});return}
  const pts=schools.flatMap(s=>s.location?[s.location]:[]);
  if(pts.length)m.fitBounds(L.latLngBounds(pts),{padding:[48,48],maxZoom:13,animate:true,duration:.5});
  else m.fitBounds(initialBounds,{padding:[22,22],animate:true,duration:.5});
 },[fitKey,schools]);
 useEffect(()=>{
  const m=map.current;if(!m||!selected?.location)return;
  const target=L.latLng(selected.location);if(m.getZoom()<12)m.flyTo(target,12,{duration:.65});else m.panTo(target,{animate:true,duration:.3});
 },[selected?.id]);
 function fit(){const m=map.current;if(!m)return;const p=schools.flatMap(s=>s.location?[s.location]:[]);if(p.length)m.fitBounds(L.latLngBounds(p),{padding:[48,48],maxZoom:13});else m.fitBounds(initialBounds);}
 const showingDistricts=!!visibleDistricts?.length;
 return <div className="map-wrap">
   <div ref={el} className="map-canvas" aria-label="Interactive geographic map of Bay Area high schools"/>
   <div className="map-tools">
    <button onClick={fit} title="Fit map to filtered schools"><Maximize2 size={17}/><span>Fit results</span></button>
    <button onClick={()=>map.current?.fitBounds(initialBounds,{padding:[22,22]})} title="Reset Bay Area view"><LocateFixed size={17}/><span>Bay Area</span></button>
    <button className={cluster?"active-tool":""} onClick={()=>setCluster(!cluster)} aria-pressed={cluster} title="Toggle marker clustering"><Layers size={17}/><span>{cluster?"Clusters on":"Clusters off"}</span></button>
   </div>
   <div className="map-legend"><div className="legend-title"><MapPin size={15}/><strong>{metricLabel}</strong></div><div className="legend-colors">{colorBands.map(b=><span key={b.label}><i style={{background:b.color}}/>{b.label}</span>)}</div><small>{metric==="enrollment"?"Colors = relative enrollment size":"Colors = relative performance score"} · markers = rank · clusters = school count{showingDistricts?" · dashed boundaries = school districts":""}</small></div>
   {tileWarning&&<div className="tile-warning">Street tiles unavailable. Showing verified school locations over Census county boundaries.</div>}
 </div>
}
