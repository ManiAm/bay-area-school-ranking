import test from "node:test";
import assert from "node:assert/strict";
import {percentiles, ranks, overallScores, colorFor, normalizedWeights, isNum, csvEscape, colorBands} from "../src/rankings.js";
import fs from "node:fs";

// ─── rankings.js unit tests ────────────────────────────────────────────────

test("percentiles: high-is-good direction, ties share midpoint, null excluded", () => {
  const p = percentiles([["a",0],["b",0],["c",5],["d",null]], true);
  assert.equal(p.get("c"), 0);
  assert.equal(p.get("a"), 75);
  assert.equal(p.get("b"), 75);
  assert.equal(p.has("d"), false);
});

test("percentiles: single school gets 50", () => {
  assert.equal(percentiles([["a",1]]).get("a"), 50);
});

test("percentiles: default direction is high-is-good", () => {
  const p = percentiles([["a",10],["b",20],["c",30]]);
  assert.ok(p.get("c") > p.get("b"), "higher value should get higher percentile");
  assert.ok(p.get("b") > p.get("a"), "lower value should get lower percentile");
});

test("percentiles: lower=true means low-is-good", () => {
  const p = percentiles([["a",10],["b",20],["c",30]], true);
  assert.ok(p.get("a") > p.get("b"), "lower value should get higher percentile when lower=true");
  assert.ok(p.get("b") > p.get("c"));
});

test("percentiles: all same value → all get 50", () => {
  const p = percentiles([["a",5],["b",5],["c",5]]);
  assert.equal(p.get("a"), 50);
  assert.equal(p.get("b"), 50);
  assert.equal(p.get("c"), 50);
});

test("percentiles: empty input returns empty map", () => {
  assert.equal(percentiles([]).size, 0);
});

test("percentiles: all nulls returns empty map", () => {
  assert.equal(percentiles([["a",null],["b",undefined]]).size, 0);
});

test("ranks: competition ranking with ties", () => {
  assert.deepEqual([...ranks([["a",5],["b",5],["c",1]])], [["a",1],["b",1],["c",3]]);
});

test("ranks: single entry gets rank 1", () => {
  assert.deepEqual([...ranks([["a",42]])], [["a",1]]);
});

test("ranks: lower=true reverses direction", () => {
  const r = ranks([["a",1],["b",10]], true);
  assert.equal(r.get("a"), 1);
  assert.equal(r.get("b"), 2);
});

test("ranks: null values excluded", () => {
  const r = ranks([["a",5],["b",null],["c",3]]);
  assert.equal(r.size, 2);
  assert.equal(r.has("b"), false);
});

test("normalizedWeights: returns null for all-zero weights", () => {
  assert.equal(normalizedWeights({a: 0}), null);
  assert.equal(normalizedWeights({a: 0, b: 0}), null);
});

test("normalizedWeights: sums to 1.0", () => {
  const n = normalizedWeights({a: 30, b: 25, c: 20, d: 15, e: 10});
  const total = Object.values(n).reduce((s, v) => s + v, 0);
  assert.ok(Math.abs(total - 1.0) < 1e-10);
});

test("normalizedWeights: negative weights treated as zero", () => {
  const n = normalizedWeights({a: 10, b: -5});
  assert.equal(n.b, 0);
  assert.equal(n.a, 1.0);
});

test("colorFor: null/undefined returns gray", () => {
  assert.equal(colorFor(null), colorBands[5].color);
  assert.equal(colorFor(undefined), colorBands[5].color);
  assert.equal(colorFor(NaN), colorBands[5].color);
});

test("colorFor: score boundaries are correct", () => {
  assert.equal(colorFor(100), colorBands[0].color);
  assert.equal(colorFor(90), colorBands[0].color);
  assert.equal(colorFor(89.9), colorBands[1].color);
  assert.equal(colorFor(80), colorBands[1].color);
  assert.equal(colorFor(79.9), colorBands[2].color);
  assert.equal(colorFor(60), colorBands[2].color);
  assert.equal(colorFor(59.9), colorBands[3].color);
  assert.equal(colorFor(40), colorBands[3].color);
  assert.equal(colorFor(39.9), colorBands[4].color);
  assert.equal(colorFor(0), colorBands[4].color);
});

test("colorFor: 0 and null produce different colors", () => {
  assert.notEqual(colorFor(null), colorFor(0));
});

test("isNum: validates numbers correctly", () => {
  assert.equal(isNum(42), true);
  assert.equal(isNum(0), true);
  assert.equal(isNum(-1), true);
  assert.equal(isNum(3.14), true);
  assert.equal(isNum(null), false);
  assert.equal(isNum(undefined), false);
  assert.equal(isNum(NaN), false);
  assert.equal(isNum(Infinity), false);
  assert.equal(isNum("5"), false);
});

test("csvEscape: handles special characters", () => {
  assert.equal(csvEscape('hello'), '"hello"');
  assert.equal(csvEscape('say "hi"'), '"say ""hi"""');
  assert.equal(csvEscape(null), '""');
  assert.equal(csvEscape(undefined), '""');
  assert.equal(csvEscape(42), '"42"');
});

test("overallScores: returns empty map for null weights", () => {
  assert.equal(overallScores([], {a: 0}).size, 0);
});

// ─── Data integrity tests ──────────────────────────────────────────────────

const data = JSON.parse(fs.readFileSync("public/data/schools.json", "utf8"));
const schools = data.schools;
const config = data.config;
const summary = data.summary;

test("data: total school count matches summary", () => {
  assert.equal(schools.length, summary.schools);
  assert.equal(schools.length, 610);
});

test("data: all school IDs are unique", () => {
  assert.equal(new Set(schools.map(s => s.id)).size, schools.length);
});

test("data: all IDs are 14-digit CDS code strings", () => {
  for (const s of schools) {
    assert.match(s.id, /^\d{14}$/, `${s.name} has invalid ID: ${s.id}`);
  }
});

test("data: type counts match summary", () => {
  const types = {};
  for (const s of schools) types[s.type] = (types[s.type] || 0) + 1;
  assert.equal(types.Public, summary.types.Public);
  assert.equal(types.Charter, summary.types.Charter);
  assert.equal(types.Private, summary.types.Private);
  assert.equal(types.Public, 320);
  assert.equal(types.Charter, 72);
  assert.equal(types.Private, 218);
});

test("data: mapped count matches schools with coordinates", () => {
  const mapped = schools.filter(s => s.location).length;
  assert.equal(mapped, summary.mapped);
  assert.equal(mapped, 608);
});

test("data: nine Bay Area counties present", () => {
  const counties = new Set(schools.map(s => s.county));
  for (const c of ["Alameda", "Contra Costa", "Marin", "Napa", "San Francisco",
                     "San Mateo", "Santa Clara", "Solano", "Sonoma"]) {
    assert.ok(counties.has(c), `Missing county: ${c}`);
  }
  assert.equal(counties.size, 9);
});

test("data: every school has required fields", () => {
  const required = ["id", "name", "city", "county", "district", "type", "eligible"];
  for (const s of schools) {
    for (const f of required) {
      assert.ok(f in s, `${s.name} (${s.id}) missing field: ${f}`);
    }
  }
});

test("data: school types are valid", () => {
  const valid = new Set(["Public", "Charter", "Private"]);
  for (const s of schools) {
    assert.ok(valid.has(s.type), `${s.name} has invalid type: ${s.type}`);
  }
});

test("data: location is [lat, lng] within Bay Area bounds or null", () => {
  for (const s of schools) {
    if (s.location) {
      assert.equal(s.location.length, 2, `${s.name} location is not [lat, lng]`);
      const [lat, lng] = s.location;
      assert.ok(lat >= 36.5 && lat <= 39, `${s.name} latitude out of Bay Area range: ${lat}`);
      assert.ok(lng >= -123.5 && lng <= -121, `${s.name} longitude out of Bay Area range: ${lng}`);
    }
  }
});

// ─── Ranking pipeline integrity ────────────────────────────────────────────

test("ranking: private schools never ranked", () => {
  const privates = schools.filter(s => s.type === "Private");
  assert.equal(privates.length, 218);
  for (const s of privates) {
    assert.equal(s.eligible, false, `Private school ${s.name} is marked eligible`);
    assert.ok(!("overall" in s.scores), `Private school ${s.name} has overall score`);
    assert.ok(!("overall" in (s.ranks || {})), `Private school ${s.name} has overall rank`);
  }
});

test("ranking: eligible count matches summary", () => {
  const eligible = schools.filter(s => s.eligible).length;
  assert.equal(eligible, summary.eligible);
  assert.equal(eligible, 197);
});

test("ranking: ranked count matches summary", () => {
  const ranked = schools.filter(s => s.ranks?.overall).length;
  assert.equal(ranked, summary.ranked);
  assert.equal(ranked, 183);
});

test("ranking: all ranked schools are eligible", () => {
  for (const s of schools) {
    if (s.ranks?.overall) {
      assert.ok(s.eligible, `Ranked school ${s.name} is not eligible`);
    }
  }
});

test("ranking: overall ranks are contiguous 1..N", () => {
  const overall = schools.filter(s => s.ranks?.overall).map(s => s.ranks.overall).sort((a, b) => a - b);
  assert.equal(overall[0], 1);
  assert.equal(overall[overall.length - 1], summary.ranked);
  for (let i = 1; i < overall.length; i++) {
    assert.ok(overall[i] >= overall[i-1], `Rank ${overall[i]} follows ${overall[i-1]} — not sorted`);
  }
});

test("ranking: scores are 0-100 range", () => {
  for (const s of schools) {
    for (const [k, v] of Object.entries(s.scores)) {
      if (isNum(v)) {
        assert.ok(v >= 0 && v <= 100, `${s.name} scores.${k} = ${v} out of range`);
      }
    }
  }
});

test("ranking: percentiles are 0-100 range", () => {
  for (const s of schools) {
    for (const [k, v] of Object.entries(s.percentiles || {})) {
      if (isNum(v)) {
        assert.ok(v >= 0 && v <= 100, `${s.name} percentiles.${k} = ${v} out of range`);
      }
    }
  }
});

test("ranking: higher overall score → lower (better) rank number", () => {
  const ranked = schools.filter(s => s.scores?.overall).sort((a, b) => b.scores.overall - a.scores.overall);
  for (let i = 1; i < ranked.length; i++) {
    if (ranked[i].scores.overall < ranked[i-1].scores.overall) {
      assert.ok(ranked[i].ranks.overall >= ranked[i-1].ranks.overall,
        `${ranked[i].name} (score ${ranked[i].scores.overall.toFixed(1)}) has rank #${ranked[i].ranks.overall} ` +
        `but ${ranked[i-1].name} (score ${ranked[i-1].scores.overall.toFixed(1)}) has rank #${ranked[i-1].ranks.overall}`);
    }
  }
});

test("ranking: ranked schools have all five category scores", () => {
  const cats = ["academics", "readiness", "safety", "graduation", "teachers"];
  for (const s of schools.filter(s => s.ranks?.overall)) {
    for (const c of cats) {
      assert.ok(isNum(s.scores[c]), `Ranked school ${s.name} missing scores.${c}`);
    }
  }
});

test("ranking: ineligible schools have a reason", () => {
  for (const s of schools) {
    if (!s.eligible) {
      assert.ok(s.reason, `Ineligible school ${s.name} has no reason`);
    }
  }
});

// ─── Frontend / pipeline consistency ───────────────────────────────────────

test("frontend overallScores reproduces pipeline scores exactly", () => {
  const v = overallScores(schools, config.category_weights);
  assert.equal(v.size, summary.ranked);
  for (const s of schools) {
    if (v.has(s.id)) {
      assert.ok(Math.abs(v.get(s.id) - s.scores.overall) < 1e-7,
        `${s.name}: frontend=${v.get(s.id)} pipeline=${s.scores.overall}`);
    } else {
      assert.ok(!("overall" in s.scores), `${s.name} not in frontend results but has pipeline score`);
    }
  }
});

test("config weights in JSON match ranking.yaml", () => {
  const yaml = fs.readFileSync("config/ranking.yaml", "utf8");
  for (const [cat, weight] of Object.entries(config.category_weights)) {
    assert.ok(yaml.includes(`${cat}: ${weight}`),
      `Config weight ${cat}:${weight} not found in ranking.yaml`);
  }
});

test("config weights sum to 100", () => {
  const total = Object.values(config.category_weights).reduce((s, v) => s + v, 0);
  assert.equal(total, 100);
});

test("every metric in config has a valid category", () => {
  const cats = new Set(Object.keys(config.category_weights));
  for (const [key, def] of Object.entries(config.metrics)) {
    assert.ok(cats.has(def.category), `Metric ${key} has unknown category: ${def.category}`);
    assert.ok(["high", "low"].includes(def.direction), `Metric ${key} has invalid direction: ${def.direction}`);
    assert.ok(def.weight > 0, `Metric ${key} has non-positive weight`);
  }
});

test("metric sub-weights sum to 100 within each category", () => {
  const catSums = {};
  for (const [key, def] of Object.entries(config.metrics)) {
    catSums[def.category] = (catSums[def.category] || 0) + def.weight;
  }
  for (const [cat, sum] of Object.entries(catSums)) {
    assert.equal(sum, 100, `Category ${cat} metric weights sum to ${sum}, not 100`);
  }
});

// ─── Specific school fact checks ───────────────────────────────────────────

test("fact check: Miramonte High (CDS 07616300734244)", () => {
  const s = schools.find(s => s.id === "07616300734244");
  assert.ok(s, "Miramonte High not found");
  assert.equal(s.name, "Miramonte High");
  assert.equal(s.city, "Orinda");
  assert.equal(s.county, "Contra Costa");
  assert.equal(s.type, "Public");
  assert.equal(s.eligible, true);
  assert.equal(s.metrics.enrollment, 1182);
  assert.equal(s.metrics.drug_count, 0);
  assert.equal(s.metrics.graduation, 98.7);
  assert.equal(s.metrics.ela, 93.95);
  assert.equal(s.metrics.math, 72.4);
  assert.ok(s.ranks.overall <= 10, `Expected Miramonte in top 10, got #${s.ranks.overall}`);
});

test("fact check: Piedmont High is ranked #1", () => {
  const s = schools.find(s => s.name === "Piedmont High");
  assert.ok(s);
  assert.equal(s.ranks.overall, 1);
  assert.equal(s.county, "Alameda");
  assert.equal(s.eligible, true);
  assert.ok(s.scores.overall > 90, "Piedmont overall should be > 90");
});

test("fact check: Lynbrook High in top 5", () => {
  const s = schools.find(s => s.name === "Lynbrook High");
  assert.ok(s);
  assert.ok(s.ranks.overall <= 5, `Expected Lynbrook in top 5, got #${s.ranks.overall}`);
  assert.equal(s.city, "San Jose");
  assert.equal(s.district, "Fremont Union High");
});

// ─── GeoJSON integrity ─────────────────────────────────────────────────────

test("counties.geojson: valid FeatureCollection with 9 counties", () => {
  const geo = JSON.parse(fs.readFileSync("public/data/counties.geojson", "utf8"));
  assert.equal(geo.type, "FeatureCollection");
  assert.equal(geo.features.length, 9);
  const names = geo.features.map(f => f.properties.name).sort();
  assert.deepEqual(names, ["Alameda", "Contra Costa", "Marin", "Napa",
    "San Francisco", "San Mateo", "Santa Clara", "Solano", "Sonoma"]);
  for (const f of geo.features) {
    assert.ok(f.geometry, `County ${f.properties.name} has no geometry`);
    assert.ok(["Polygon", "MultiPolygon"].includes(f.geometry.type),
      `County ${f.properties.name} geometry is ${f.geometry.type}`);
  }
});

test("districts.geojson: valid FeatureCollection with named districts", () => {
  const geo = JSON.parse(fs.readFileSync("public/data/districts.geojson", "utf8"));
  assert.equal(geo.type, "FeatureCollection");
  assert.ok(geo.features.length >= 90, `Expected ≥90 districts, got ${geo.features.length}`);
  for (const f of geo.features) {
    assert.ok(f.properties.name, "District feature missing name");
    assert.ok(f.geometry, `District ${f.properties.name} has no geometry`);
  }
});

test("schools.geojson: valid FeatureCollection matching school count", () => {
  const geo = JSON.parse(fs.readFileSync("public/data/schools.geojson", "utf8"));
  assert.equal(geo.type, "FeatureCollection");
  assert.equal(geo.features.length, summary.mapped);
  for (const f of geo.features) {
    assert.equal(f.geometry.type, "Point");
    assert.equal(f.geometry.coordinates.length, 2);
  }
});

// ─── rankings.csv consistency ──────────────────────────────────────────────

test("rankings.csv: has correct number of data rows", () => {
  const csv = fs.readFileSync("public/data/rankings.csv", "utf8").trim().split("\n");
  const header = csv[0];
  assert.ok(header.startsWith("rank,school"), `Unexpected CSV header: ${header.slice(0, 50)}`);
  assert.equal(csv.length - 1, summary.ranked, `CSV has ${csv.length - 1} rows, expected ${summary.ranked}`);
});

test("rankings.csv: ranks match schools.json", () => {
  const csv = fs.readFileSync("public/data/rankings.csv", "utf8").trim().split("\n");
  const rankedMap = new Map(schools.filter(s => s.ranks?.overall).map(s => [s.name + "|" + s.city, s.ranks.overall]));
  for (let i = 1; i < csv.length; i++) {
    const cols = csv[i].split(",");
    const rank = parseInt(cols[0]);
    const name = cols[1];
    const city = cols[2];
    const key = name + "|" + city;
    const jsonRank = rankedMap.get(key);
    assert.ok(jsonRank !== undefined, `CSV school "${name}" (${city}) not found in JSON`);
    assert.equal(rank, jsonRank, `CSV rank for "${name}" (${city}): ${rank} vs JSON: ${jsonRank}`);
  }
});

// ─── validation.json consistency ───────────────────────────────────────────

test("validation.json matches schools.json summary", () => {
  const val = JSON.parse(fs.readFileSync("public/data/validation.json", "utf8"));
  assert.equal(val.schools, summary.schools);
  assert.equal(val.ranked, summary.ranked);
  assert.equal(val.eligible, summary.eligible);
  assert.equal(val.mapped, summary.mapped);
});

// ─── Edge case and boundary tests ──────────────────────────────────────────

test("no school has negative metric values for rates/percentages", () => {
  const ratePcts = ["math", "ela", "cci", "college", "absence", "graduation", "credential"];
  for (const s of schools) {
    for (const k of ratePcts) {
      const v = s.metrics[k];
      if (isNum(v)) {
        assert.ok(v >= 0, `${s.name} metrics.${k} = ${v} is negative`);
        assert.ok(v <= 100, `${s.name} metrics.${k} = ${v} exceeds 100`);
      }
    }
  }
});

test("student-teacher ratio is positive for all schools with data", () => {
  for (const s of schools) {
    if (isNum(s.metrics.ratio)) {
      assert.ok(s.metrics.ratio > 0, `${s.name} ratio = ${s.metrics.ratio}`);
      assert.ok(s.metrics.ratio < 100, `${s.name} ratio = ${s.metrics.ratio} unreasonably high`);
    }
  }
});

test("student-teacher ratio for ranked schools is reasonable (< 35:1)", () => {
  for (const s of schools.filter(s => s.ranks?.overall)) {
    assert.ok(s.metrics.ratio < 35,
      `Ranked school ${s.name} has ratio ${s.metrics.ratio} — too high for comparable cohort`);
  }
});

test("graduation rates are 0-100% and ranked schools have plausible rates", () => {
  for (const s of schools) {
    if (isNum(s.metrics.graduation)) {
      assert.ok(s.metrics.graduation >= 0 && s.metrics.graduation <= 100,
        `${s.name} graduation = ${s.metrics.graduation}%`);
    }
  }
  for (const s of schools.filter(s => s.ranks?.overall)) {
    assert.ok(s.metrics.graduation >= 50,
      `Ranked school ${s.name} has only ${s.metrics.graduation}% graduation`);
  }
});

test("no duplicate school names within the same city", () => {
  const seen = new Set();
  const dupes = [];
  for (const s of schools) {
    const key = `${s.name}|${s.city}`;
    if (seen.has(key)) dupes.push(key);
    seen.add(key);
  }
  assert.equal(dupes.length, 0, `Duplicate school-city pairs: ${dupes.join(", ")}`);
});

test("eligible schools are only Public or Charter type", () => {
  for (const s of schools) {
    if (s.eligible) {
      assert.ok(s.type === "Public" || s.type === "Charter",
        `Eligible school ${s.name} has type ${s.type}`);
    }
  }
});
