"""Theme the OpenFreeMap Positron style; keep public data attribution intact."""

import json
import sys
from pathlib import Path

source = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
paper, ink, teal = "#F4F1EA", "#15212A", "#134E5E"
source["name"] = "Bac Lieu — paper, teal and terracotta"
source["metadata"] = {
    "source": "https://tiles.openfreemap.org/styles/positron",
    "provider": "OpenFreeMap / OpenMapTiles / OpenStreetMap contributors",
    "note": "Custom palette; geographic data and place names come from the vector tiles.",
}
source.pop("sprite", None)
source["sources"].pop("ne2_shaded", None)
source["sources"]["openmaptiles"]["attribution"] = (
    '<a href="https://openfreemap.org/">OpenFreeMap</a> · '
    '<a href="https://openmaptiles.org/">OpenMapTiles</a> · '
    '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
)
layers = []
for layer in source["layers"]:
    lid, kind = layer["id"], layer["type"]
    if "shield" in lid or "airport" in lid or "railway" in lid:
        continue
    paint = layer.setdefault("paint", {})
    if kind == "background":
        paint["background-color"] = paper
    elif kind == "fill":
        color = "#E9E4D9"
        if lid == "water":
            color = "#B8CFCA"
        elif lid == "park" or "wood" in lid:
            color = "#D4DFD0"
        elif lid == "building":
            color = "#DCD7CB"
        paint["fill-color"] = color
        if "fill-outline-color" in paint:
            paint["fill-outline-color"] = "#CEC7B9"
    elif kind == "line":
        color = "#FFFCF5"
        if "water" in lid:
            color = "#A3C2BE"
        elif "casing" in lid:
            color = "#D7C9B5"
        elif "motorway" in lid:
            color = "#E5B08B"
        elif "boundary" in lid:
            color = "#8A9D91"
        elif "path" in lid:
            color = "#C2B39C"
        paint["line-color"] = color
    elif kind == "symbol":
        layout = layer.setdefault("layout", {})
        layout.pop("icon-image", None)
        if "text-field" in layout:
            layout["text-field"] = [
                "coalesce",
                ["get", "name:en"],
                ["get", "name:latin"],
                ["get", "name"],
            ]
        paint["text-color"] = (
            teal if "water" in lid or "place" == layer.get("source-layer") else ink
        )
        paint["text-halo-color"] = paper
        paint["text-halo-width"] = 1.3
    layers.append(layer)
source["layers"] = layers
target = Path(__file__).resolve().parents[1] / "assets" / "street-map-style.json"
target.write_text(
    json.dumps(source, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
)
print(f"Wrote {len(layers)} flat layers, {target.stat().st_size} bytes: {target}")
