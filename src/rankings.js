// Independent of React; shared by the interactive map, rankings and comparison.
export const colorBands = [
  {label:"90–100",color:"#167457"},{label:"80–89",color:"#57a262"},
  {label:"60–79",color:"#d9b13d"},{label:"40–59",color:"#df8847"},
  {label:"0–39",color:"#c95659"},{label:"No score",color:"#8995a3"}
];
export const isNum = v=>typeof v==="number"&&Number.isFinite(v);
export function colorFor(v){if(!isNum(v))return colorBands[5].color;return colorBands[v>=90?0:v>=80?1:v>=60?2:v>=40?3:4].color}
export function ranks(pairs,lower=false){
  const vals=pairs.filter(([,v])=>isNum(v)).sort((a,b)=>(lower?a[1]-b[1]:b[1]-a[1])||a[0].localeCompare(b[0]));
  const m=new Map();let prev=null,rank=0;vals.forEach(([id,v],i)=>{if(!i||v!==prev)rank=i+1;m.set(id,rank);prev=v});return m
}
export function percentiles(pairs,lower=false){
  const vals=pairs.filter(([,v])=>isNum(v)).sort((a,b)=>(lower?b[1]-a[1]:a[1]-b[1]));
  const m=new Map();let i=0;while(i<vals.length){let j=i+1;while(j<vals.length&&vals[j][1]===vals[i][1])j++;
    const score=vals.length===1?50:(i+j-1)*50/(vals.length-1);
    for(let k=i;k<j;k++)m.set(vals[k][0],score);i=j
  }return m
}
export function normalizedWeights(weights){const total=Object.values(weights).reduce((sum,w)=>sum+Math.max(0,Number(w)||0),0);return total?Object.fromEntries(Object.entries(weights).map(([k,v])=>[k,Math.max(0,v)/total])):null}
export function overallScores(schools,weights){
  const norm=normalizedWeights(weights);if(!norm)return new Map();
  return new Map(schools.filter(s=>s.eligible&&Object.keys(norm).every(c=>isNum(s.scores[c]))).map(s=>[s.id,Object.entries(norm).reduce((sum,[c,w])=>sum+s.scores[c]*w,0)]));
}
export function csvEscape(v){return '"'+String(v??"").replaceAll('"','""')+'"'}
