"""Build Bay Area school-district boundary polygons from US Census 2024 cartographic files.

Downloads three shapefiles (unified, secondary, elementary) for California,
matches them to the district names present in schools.json, and outputs a
single GeoJSON FeatureCollection.
"""
import json, struct, zipfile, pathlib, urllib.request, argparse, re

BASE = "https://www2.census.gov/geo/tiger/GENZ2024/shp/"
URLS = {
    "unified":    BASE + "cb_2024_06_unsd_500k.zip",
    "secondary":  BASE + "cb_2024_06_scsd_500k.zip",
    "elementary": BASE + "cb_2024_06_elsd_500k.zip",
}

# Bay Area bounding box (generous) to pre-filter before name matching.
LAT_MIN, LAT_MAX = 36.8, 39.0
LON_MIN, LON_MAX = -123.6, -121.0

# Explicit aliases for CDE ↔ Census name mismatches.
ALIASES = {
    "alameda city unified": "alameda unified",
    "los gatos saratoga joint union": "los gatos saratoga union high",
}


def _normalize(name: str) -> str:
    """Reduce a district name to a canonical key for matching."""
    n = name.lower().replace(".", "").replace("-", " ").strip()
    # Only strip the trailing "school district" / "district" suffix.
    n = re.sub(r"\s+school\s+district\s*$", "", n)
    n = re.sub(r"\s+district\s*$", "", n)
    # Canonical abbreviations so "Mt."/"Mount" and "St."/"Saint" match.
    n = re.sub(r"\bmt\b", "mount", n)
    n = re.sub(r"\bst\b", "saint", n)
    return " ".join(n.split())


def _parse_shapefile(zippath: pathlib.Path):
    """Yield (name_field, geometry_coords, bbox) for each Polygon record."""
    with zipfile.ZipFile(zippath) as z:
        dbf = z.read(next(n for n in z.namelist() if n.endswith(".dbf")))
        shp = z.read(next(n for n in z.namelist() if n.endswith(".shp")))
    n_records, header_len, record_len = struct.unpack_from("<IHH", dbf, 4)
    fields = []
    pos, offset = 32, 1
    while dbf[pos] != 13:
        fname = dbf[pos : pos + 11].split(b"\0")[0].decode()
        flen = dbf[pos + 16]
        fields.append((fname, offset, flen))
        offset += flen
        pos += 32
    # Parse shape records (variable-length).
    shape_records = []
    pos = 100
    while pos < len(shp):
        _, content_len = struct.unpack_from(">II", shp, pos)
        start = pos + 8
        end = start + content_len * 2
        shape_records.append(shp[start:end])
        pos = end
    for i in range(n_records):
        rec = dbf[header_len + i * record_len : header_len + (i + 1) * record_len]
        data = {k: rec[o : o + l].decode("latin1").strip() for k, o, l in fields}
        name = data.get("NAME", "")
        if not name:
            continue
        s = shape_records[i]
        typ = struct.unpack_from("<i", s)[0]
        if typ == 0:  # Null shape
            continue
        assert typ in (5, 15, 25), f"Unexpected shape type {typ}"
        bbox = struct.unpack_from("<4d", s, 4)  # xmin, ymin, xmax, ymax
        n_parts, n_points = struct.unpack_from("<ii", s, 36)
        starts = list(struct.unpack_from("<" + "i" * n_parts, s, 44)) + [n_points]
        pts_offset = 44 + 4 * n_parts
        pts = [
            list(struct.unpack_from("<dd", s, pts_offset + 16 * j))
            for j in range(n_points)
        ]
        polys = []
        for a, b in zip(starts, starts[1:]):
            ring = [[round(p[0], 5), round(p[1], 5)] for p in pts[a:b]]
            area = sum(
                p[0] * q[1] - q[0] * p[1] for p, q in zip(ring, ring[1:])
            )
            if area < 0 or not polys:
                polys.append([ring])
            else:
                polys[-1].append(ring)
        yield name, polys, bbox


def build(cache_dir: pathlib.Path, schools_path: pathlib.Path, out: str):
    # Load known district names from schools.json.
    with open(schools_path) as f:
        sdata = json.load(f)
    known = {}
    for s in sdata["schools"]:
        d = s.get("district", "")
        if d:
            known[_normalize(d)] = d  # normalized → original CDE name

    matched, sources = set(), []
    features = []
    for dtype, url in URLS.items():
        zpath = cache_dir / f"districts_{dtype}.zip"
        if not zpath.exists():
            print(f"Downloading {dtype} districts …")
            zpath.parent.mkdir(parents=True, exist_ok=True)
            urllib.request.urlretrieve(url, zpath)
        sources.append(url)
        for name, polys, bbox in _parse_shapefile(zpath):
            xmin, ymin, xmax, ymax = bbox
            # Quick geographic filter: skip districts clearly outside Bay Area.
            if xmax < LON_MIN or xmin > LON_MAX or ymax < LAT_MIN or ymin > LAT_MAX:
                continue
            nkey = _normalize(name)
            # Apply aliases before lookup.
            nkey = ALIASES.get(nkey, nkey)
            cde_name = known.get(nkey)
            if not cde_name:
                # Try partial prefix match for tricky names.
                for kn, cn in known.items():
                    if kn.startswith(nkey) or nkey.startswith(kn):
                        cde_name = cn
                        break
            if not cde_name:
                continue
            if cde_name in matched:
                continue
            matched.add(cde_name)
            features.append(
                {
                    "type": "Feature",
                    "properties": {"name": cde_name, "type": dtype},
                    "geometry": {
                        "type": "MultiPolygon",
                        "coordinates": polys,
                    },
                }
            )
    features.sort(key=lambda f: f["properties"]["name"])
    unmatched = set(known.values()) - matched
    if unmatched:
        print(
            f"  {len(unmatched)} districts without Census boundaries "
            f"(County Offices, SBE, etc.):"
        )
        for u in sorted(unmatched):
            print(f"    - {u}")
    print(f"Wrote {len(features)} district boundaries to {out}")
    pathlib.Path(out).parent.mkdir(parents=True, exist_ok=True)
    pathlib.Path(out).write_text(
        json.dumps(
            {"type": "FeatureCollection", "features": features, "sources": sources},
            separators=(",", ":"),
        )
    )


if __name__ == "__main__":
    p = argparse.ArgumentParser(description="Build Bay Area school district boundaries")
    p.add_argument("--cache", default=".cache")
    p.add_argument("--schools", default="public/data/schools.json")
    p.add_argument("--out", default="public/data/districts.geojson")
    a = p.parse_args()
    build(pathlib.Path(a.cache), pathlib.Path(a.schools), a.out)
