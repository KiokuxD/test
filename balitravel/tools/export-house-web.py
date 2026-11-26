import hashlib
import json
import struct
from collections import Counter, defaultdict
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets/house-prince-2.5d.blend"
OUTPUT = ROOT / "assets/house-prince.glb"
META = ROOT / "assets/house-prince-model.json"
assert bpy.app.background, "Run in a separate background Blender process."
assert Path(bpy.data.filepath).resolve() == SOURCE.resolve(), (
    "Load canonical source first."
)
source_hash = hashlib.sha256(SOURCE.read_bytes()).hexdigest()
original = list(bpy.context.scene.objects)
geometry = [o for o in original if o.type in {"MESH", "CURVE"}]
deps = bpy.context.evaluated_depsgraph_get()
before = 0
for obj in geometry:
    evaluated = obj.evaluated_get(deps)
    mesh = evaluated.to_mesh()
    mesh.calc_loop_triangles()
    before += len(mesh.loop_triangles)
    evaluated.to_mesh_clear()

excluded_prefixes = ("Finite terracotta diorama plinth", "Subtle courtyard grout")
excluded = [o for o in geometry if o.name.startswith(excluded_prefixes)]
kept = [o for o in geometry if o not in excluded]
assert any(
    o.name.startswith("Prince house with stepped street entry corner") for o in kept
)
assert any(o.name.startswith("Small dark gabled street entrance canopy") for o in kept)
assert len(excluded) == 61, "Review staging exclusions if source scene changes."
removed_bevels = reduced_curves = simplified_ornaments = 0
for obj in kept:
    for modifier in list(obj.modifiers):
        if modifier.type == "BEVEL" and modifier.width <= 0.03:
            obj.modifiers.remove(modifier)
            removed_bevels += 1
        elif modifier.type == "WEIGHTED_NORMAL":
            obj.modifiers.remove(modifier)
    if obj.type == "CURVE":
        obj.data.bevel_resolution = 0
        obj.data.resolution_u = min(obj.data.resolution_u, 4)
        reduced_curves += 1
    if obj.name.startswith(
        ("Turned white stone spindle", "Scalloped white ceramic hip cap")
    ):
        modifier = obj.modifiers.new("Web ornament tessellation", "DECIMATE")
        modifier.ratio = 0.40
        modifier.use_collapse_triangulate = True
        simplified_ornaments += 1

materials = {}
for obj in kept:
    for slot in obj.material_slots:
        source = slot.material
        if source is None or source.name in materials:
            continue
        bsdf = (
            source.node_tree.nodes.get("Principled BSDF") if source.use_nodes else None
        )
        color = (
            tuple(bsdf.inputs["Base Color"].default_value)
            if bsdf
            else tuple(source.diffuse_color)
        )
        roughness = float(bsdf.inputs["Roughness"].default_value) if bsdf else 0.82
        material = bpy.data.materials.new(source.name + " Web")
        material.use_nodes = True
        principled = material.node_tree.nodes.get("Principled BSDF")
        principled.inputs["Base Color"].default_value = color
        principled.inputs["Roughness"].default_value = roughness
        principled.inputs["Metallic"].default_value = 0
        material.use_backface_culling = False
        materials[source.name] = material

deps = bpy.context.evaluated_depsgraph_get()
groups = defaultdict(lambda: {"vertices": [], "faces": [], "smooth": []})
source_lo, source_hi = [float("inf")] * 3, [float("-inf")] * 3
for obj in kept:
    evaluated = obj.evaluated_get(deps)
    mesh = evaluated.to_mesh()
    world = [obj.matrix_world @ v.co for v in mesh.vertices]
    for point in world:
        for axis in range(3):
            source_lo[axis] = min(source_lo[axis], point[axis])
            source_hi[axis] = max(source_hi[axis], point[axis])
    for polygon in mesh.polygons:
        source_material = mesh.materials[polygon.material_index]
        group = groups[source_material.name]
        start = len(group["vertices"])
        group["vertices"].extend(tuple(world[i]) for i in polygon.vertices)
        group["faces"].append(tuple(range(start, start + len(polygon.vertices))))
        group["smooth"].append(
            polygon.use_smooth
            or obj.name.startswith(
                ("Turned white stone spindle", "Scalloped white ceramic hip cap")
            )
        )
    evaluated.to_mesh_clear()

offset = Vector(
    ((source_lo[0] + source_hi[0]) / 2, (source_lo[1] + source_hi[1]) / 2, source_lo[2])
)
bpy.ops.object.select_all(action="DESELECT")
exported = []
for name, group in sorted(groups.items()):
    mesh = bpy.data.meshes.new(name + " grouped mesh")
    mesh.from_pydata(
        [tuple(Vector(v) - offset) for v in group["vertices"]], [], group["faces"]
    )
    mesh.materials.append(materials[name])
    for polygon, smooth in zip(mesh.polygons, group["smooth"]):
        polygon.use_smooth = smooth
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=0.000001)
    bmesh.ops.dissolve_degenerate(bm, edges=list(bm.edges), dist=0.000001)
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.select_set(True)
    exported.append(obj)
assert len(exported) <= 20
bpy.context.view_layer.objects.active = exported[0]
bpy.ops.export_scene.gltf(
    filepath=str(OUTPUT),
    export_format="GLB",
    use_selection=True,
    export_yup=True,
    export_apply=True,
    export_animations=False,
    export_cameras=False,
    export_lights=False,
    export_texcoords=False,
    export_normals=True,
    export_tangents=False,
    export_materials="EXPORT",
    export_draco_mesh_compression_enable=False,
    export_extras=False,
    export_vertex_color="NONE",
    will_save_settings=False,
)
data = OUTPUT.read_bytes()
magic, version, length = struct.unpack_from("<4sII", data)
assert (magic, version, length) == (b"glTF", 2, len(data))
json_size, chunk_type = struct.unpack_from("<II", data, 12)
assert chunk_type == 0x4E4F534A
document = json.loads(data[20 : 20 + json_size])
primitives = [p for m in document["meshes"] for p in m["primitives"]]
triangles = sum(document["accessors"][p["indices"]]["count"] // 3 for p in primitives)
positions = [document["accessors"][p["attributes"]["POSITION"]] for p in primitives]
lower = [min(p["min"][i] for p in positions) for i in range(3)]
upper = [max(p["max"][i] for p in positions) for i in range(3)]
assert triangles <= 50000 and len(primitives) <= 20
assert abs(lower[1]) < 0.00001
assert not document.get("images") and not document.get("extensionsRequired")
assert hashlib.sha256(SOURCE.read_bytes()).hexdigest() == source_hash
metadata = {
    "asset": OUTPUT.name,
    "bytes": len(data),
    "sha256": hashlib.sha256(data).hexdigest(),
    "triangles": triangles,
    "primitives": len(primitives),
    "materials": [m["name"] for m in document["materials"]],
    "bounds": {
        "min": lower,
        "max": upper,
        "size": [b - a for a, b in zip(lower, upper)],
    },
    "source": {
        "asset": SOURCE.name,
        "sha256": source_hash,
        "geometry_objects": len(geometry),
        "evaluated_triangles": before,
        "materials": len(
            {s.material.name for o in geometry for s in o.material_slots if s.material}
        ),
    },
    "coordinates": {
        "units": "Runtime convention 1 model unit = 1 m; illustrative, not surveyed meters.",
        "source_unit_setting": bpy.context.scene.unit_settings.system,
        "source_scale_length": bpy.context.scene.unit_settings.scale_length,
        "mapping": "glTF (x,y,z) = Blender (x-offset.x,z-offset.z,-(y-offset.y))",
        "source_origin_offset": list(offset),
        "up": "+Y",
        "ground": "minimum Y = 0",
        "street_facade": "-Z (original Blender +Y)",
        "courtyard_facade": "+Z (original Blender -Y)",
        "recessed_entry_corner": "+X / -Z",
    },
    "optimization": {
        "compression": "none; raw glTF 2.0, no runtime decoder",
        "small_bevel_modifiers_removed": removed_bevels,
        "curves_four_sided": reduced_curves,
        "ornaments_decimated_40_percent": simplified_ornaments,
        "joined_by_material": True,
        "coincident_vertices_weld_tolerance": 0.000001,
        "excluded_objects": dict(Counter(o.name.split(".")[0] for o in excluded)),
        "non_geometry_excluded": {"CAMERA": 2, "LIGHT": 2},
        "roof_material": "Constant source PBR base color/roughness; procedural noise bump omitted.",
        "visual_risks": [
            "Small bevels removed; edges look crisper.",
            "Stone spindles and ceramic caps reduced; silhouettes slightly coarser.",
            "Four-sided curve tubes may show facets at close range.",
            "Courtyard staging omitted; entrance steps retained.",
            "Round ornaments use smooth normals; architectural flat faces stay flat.",
        ],
    },
}
META.write_text(json.dumps(metadata, indent=2) + "\n", encoding="utf-8")
print("HOUSE_WEB_EXPORT=" + json.dumps(metadata))
