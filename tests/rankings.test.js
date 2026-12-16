import test from "node:test";
import assert from "node:assert/strict";
import {percentiles,ranks,overallScores,colorFor,normalizedWeights} from "../src/rankings.js";
import fs from "node:fs";
test("percentiles favor desired direction, ties share midpoint, missing excluded",()=>{
 const p=percentiles([["a",0],["b",0],["c",5],["d",null]],true);
 assert.equal(p.get("c"),0);assert.equal(p.get("a"),75);assert.equal(p.get("b"),75);assert.equal(p.has("d"),false);
 assert.equal(percentiles([["a",1]]).get("a"),50);
});
test("competition ranking ties",()=>assert.deepEqual([...ranks([["a",5],["b",5],["c",1]])],[["a",1],["b",1],["c",3]]));
test("zero weights cannot produce a composite",()=>assert.equal(normalizedWeights({a:0}),null));
test("frontend default composite reproduces pipeline",()=>{
 const d=JSON.parse(fs.readFileSync("public/data/schools.json","utf8"));const v=overallScores(d.schools,d.config.category_weights);
 assert.equal(v.size,d.summary.ranked);for(const s of d.schools){if(v.has(s.id))assert.ok(Math.abs(v.get(s.id)-s.scores.overall)<1e-7);else assert.equal(s.scores.overall,undefined)}
});
test("verified raw school facts and data shape",()=>{
 const d=JSON.parse(fs.readFileSync("public/data/schools.json","utf8"));const s=d.schools.find(s=>s.id==="07616300734244");
 assert.equal(s.metrics.enrollment,1182);assert.equal(s.metrics.drug_count,0);assert.equal(s.metrics.graduation,98.7);
 assert.equal(s.metrics.ela,93.95);assert.equal(s.metrics.math,72.4);
 assert.equal(new Set(d.schools.map(s=>s.id)).size,d.schools.length);
 assert.equal(d.schools.filter(s=>s.location).length,d.summary.mapped);
 assert.ok(d.schools.filter(s=>s.type==="Private").every(s=>!s.eligible&&!('overall'in s.scores)));
 assert.ok(d.schools.every(s=>Object.values(s.scores).every(x=>x>=0&&x<=100)));
});
test("score colors and no data",()=>assert.notEqual(colorFor(null),colorFor(0)));
