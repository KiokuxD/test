"""Build historical ADM2 paths; py -3.12 tools/build-detail-data.py [--check].

Shapely is loaded only for this process, never installed into the application.
No geometry repair, clipping, coordinate fitting, or independent simplification.
"""

import hashlib
import json
import math
import os
from pathlib import Path
import sys

sys.path.insert(
    0, os.environ.get("DETAIL_TOOLS", "D:/cache/temp/opencode/balitravel-p2-tools")
)
import shapely
from shapely.geometry import shape
from shapely.ops import transform, unary_union

ROOT = Path(__file__).resolve().parents[1]
SOURCES = ROOT / "data/sources"
CACHE = Path("D:/cache/temp/opencode/balitravel-p2-data")
SOURCE_NAME = "bac-lieu-adm2-source-features.geojson"
METADATA_NAME = "ADM2-metaData.json"
URL_BASE = "https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/9469f09/releaseData/gbOpen/VNM/ADM2/"
NAMES = {
    "81297802B6284379291034": ("bac-lieu", "Bạc Liêu"),
    "81297802B21221579574343": ("dong-hai", "Đông Hải"),
    "81297802B74217032443586": ("gia-rai", "Giá Rai"),
    "81297802B62740202990840": ("hoa-binh", "Hòa Bình"),
    "81297802B80223312825495": ("hong-dan", "Hồng Dân"),
    "81297802B5473399388769": ("phuoc-long", "Phước Long"),
    "81297802B93911642889100": ("vinh-loi", "Vĩnh Lợi"),
}


def rings(geometry):
    polygons = [geometry] if geometry.geom_type == "Polygon" else geometry.geoms
    return [ring for p in polygons for ring in [p.exterior, *p.interiors]]


def svg_path(geometry):
    # repr preserves doubles: identical shared vertices serialize identically.
    return " ".join(
        "M " + " L ".join(f"{x!r} {y!r}" for x, y in ring.coords) + " Z"
        for ring in rings(geometry)
    )


def projection(vn34):
    # Same mainland ring filtering, extent and Mercator fit as build-map-data.mjs.
    points = []
    for feature in vn34["features"]:
        geom = feature["geometry"]
        rr = (
            geom["coordinates"]
            if geom["type"] == "Polygon"
            else [r for p in geom["coordinates"] for r in p]
        )
        for ring in rr:
            lon = sum(p[0] for p in ring) / len(ring)
            lat = sum(p[1] for p in ring) / len(ring)
            if 102 <= lon <= 110.2 and 8 <= lat <= 23.6:
                points.extend(ring)
    xs = [lon * math.pi / 180 for lon, lat in points]
    ys = [math.log(math.tan(math.pi / 4 + lat * math.pi / 360)) for lon, lat in points]
    scale = 1520 / (max(ys) - min(ys))
    offset_x = 500 - (min(xs) + max(xs)) / 2 * scale

    def project(lon, lat, z=None):
        return (
            lon * math.pi / 180 * scale + offset_x,
            (max_y - math.log(math.tan(math.pi / 4 + lat * math.pi / 360))) * scale
            + 40,
        )

    max_y = max(ys)
    return project, {
        "type": "Mercator",
        "viewBox": "0 0 1000 1600",
        "scale": scale,
        "offsetX": offset_x,
        "maxMercatorY": max_y,
        "pad": 40,
    }


def build():
    check = "--check" in sys.argv
    SOURCES.mkdir(parents=True, exist_ok=True)
    for name in (SOURCE_NAME, METADATA_NAME):
        target = SOURCES / name
        if not target.exists():
            if check:
                raise ValueError(f"Missing cached source: {target}")
            target.write_bytes((CACHE / name).read_bytes())
    collection = json.loads((SOURCES / SOURCE_NAME).read_text(encoding="utf-8"))
    metadata = json.loads((SOURCES / METADATA_NAME).read_text(encoding="utf-8"))
    features = collection["features"]
    assert len(features) == 7 and {f["properties"]["shapeID"] for f in features} == set(
        NAMES
    )
    raw = [shape(f["geometry"]) for f in features]
    # Fail closed on bad shared boundaries. Never make_valid/buffer/repair silently.
    assert all(g.is_valid for g in raw), (
        "Invalid source polygon: fetch pinned full ADM2 and report"
    )
    assert bool(shapely.coverage_is_valid(raw)), (
        "Invalid source coverage: fetch pinned full ADM2 and report"
    )
    assert all(
        a.intersection(b).area == 0 for i, a in enumerate(raw) for b in raw[i + 1 :]
    )
    raw_union = unary_union(raw)
    assert raw_union.is_valid
    vn_path = (
        Path(os.environ.get("GEO_DIR", "D:/cache/temp/opencode/geo")) / "vn34.geojson"
    )
    vn34 = json.loads(vn_path.read_text(encoding="utf-8"))
    project, projection_info = projection(vn34)
    projected = [transform(project, g) for g in raw]
    union = unary_union(projected)
    assert union.is_valid and shapely.coverage_is_valid(projected)
    hashes = [
        {
            "path": f"data/sources/{name}",
            "sha256": hashlib.sha256((SOURCES / name).read_bytes()).hexdigest(),
        }
        for name in (SOURCE_NAME, METADATA_NAME)
    ]
    source = {
        "url": URL_BASE + "geoBoundaries-VNM-ADM2_simplified.geojson",
        "license": metadata["boundaryLicense"],
        "accessed": "2026-11-17",
        "commit": "9469f09",
        "codeSystem": "geoBoundaries shapeID (not government code)",
        "files": hashes,
    }
    districts = []
    for feature, geom in zip(features, projected):
        code = feature["properties"]["shapeID"]
        district_id, name = NAMES[code]
        anchor = geom.representative_point()
        assert geom.contains(anchor)
        districts.append(
            {
                "id": district_id,
                "name": name,
                "code": code,
                "d": svg_path(geom),
                "source": source,
                "anchor": [anchor.x, anchor.y],
            }
        )
    ca_mau = shape(
        next(
            f["geometry"]
            for f in vn34["features"]
            if f["properties"]["ten_tinh"] == "Cà Mau"
        )
    )
    assert ca_mau.is_valid, "Cannot measure seam against invalid vn34 geometry"
    # GEOS overlay is exact for input doubles; km² conversion is local approximate.
    local = lambda lon, lat, z=None: (
        lon * 111320 * math.cos(math.radians(9.3)),
        lat * 111320,
    )
    outside = raw_union.difference(ca_mau)
    seam = {
        "compatible": outside.is_empty,
        "outsideHostKm2Approx": transform(local, outside).area / 1e6,
        "method": "GEOS difference; local equirectangular area at 9.3 degrees",
        "action": "Reported only; no clipping, repair or invented geography",
        "hostSha256": hashlib.sha256(vn_path.read_bytes()).hexdigest(),
    }
    topology = {
        "rawValid": True,
        "rawCoverageValid": True,
        "projectedCoverageValid": True,
        "unionValid": True,
        "pairwiseOverlapArea": 0,
        "repaired": False,
        "simplified": False,
        "reason": "Source already below 2000 vertices; preserve exact boundaries",
        "vertexCount": sum(len(r.coords) for g in projected for r in rings(g)),
        "unionVertexCount": sum(len(r.coords) for r in rings(union)),
        "shapely": shapely.__version__,
        "geos": shapely.geos_version_string,
    }
    data = {
        "schema": 1,
        "historical": True,
        "snapshot": metadata["boundaryYear"],
        "source": source,
        "districts": districts,
        "pins": [],
        "silhouette": {"id": "VN-55", "name": "Bạc Liêu", "d": svg_path(union)},
        "bounds": list(union.bounds),
        "projection": projection_info,
        "diagnostics": {
            "topology": topology,
            "seam": seam,
            "legalMembership": "Spatial selection audited; official government codes unverified",
        },
    }
    artifact = ROOT / "data/bac-lieu-districts.json"
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n"
    manifest = {
        "source": source,
        "metadataUrl": URL_BASE + "geoBoundaries-VNM-ADM2-metaData.json",
        "selection": "Seven unchanged features selected by shapeID; original properties retained",
        "upstreamSha256": "2dff75b58e71f736ca9fd6ef7c859be40c6f9a9b7ae5cd0806b36fe8cfa4c4f6",
    }
    if check:
        assert artifact.read_text(encoding="utf-8") == payload, (
            "Artifact is stale; rebuild"
        )
        assert (
            json.loads((SOURCES / "manifest.json").read_text(encoding="utf-8"))
            == manifest
        )
    else:
        artifact.write_text(payload, encoding="utf-8")
        (SOURCES / "manifest.json").write_text(
            json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
        )
    print(
        json.dumps(
            {
                "check": check,
                "vertices": topology["vertexCount"],
                "bytes": len(payload.encode()),
                "seam": seam,
            }
        )
    )


if __name__ == "__main__":
    build()
