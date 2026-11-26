import bpy
import math
from mathutils import Vector
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
ASSET_DIR = ROOT / "assets"
ASSET_DIR.mkdir(exist_ok=True)
BLEND_PATH = ASSET_DIR / "house-prince-2.5d.blend"
RENDER_PATH = ASSET_DIR / "house-prince-2.5d.png"


bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
for material in list(bpy.data.materials):
    bpy.data.materials.remove(material)


def material(name, color, roughness=0.82):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Roughness"].default_value = roughness
    return mat


wall = material("Warm pale yellow plaster", (0.93, 0.85, 0.62))
trim = material("White painted cornices", (0.98, 0.97, 0.91))
shadow = material("Recessed opening", (0.008, 0.015, 0.020))
blue = material("Saturated teal painted wood", (0.035, 0.39, 0.48))
blue_light = material("Teal louver highlights", (0.065, 0.48, 0.56))
iron = material("Black painted ironwork", (0.025, 0.035, 0.035))
ground = material("Muted terracotta courtyard", (0.54, 0.29, 0.20))
grout = material("Subtle courtyard tile joints", (0.46, 0.25, 0.18))
roof_tile = material("Weathered red clay tile", (0.48, 0.115, 0.065))
roof_rib = material("Subtle terracotta tile edges", (0.52, 0.14, 0.08))
terrace = material("Weathered flat gray roof terrace", (0.51, 0.52, 0.49))
ornament = material("Faded patterned frieze backing", (0.75, 0.58, 0.40))
# Fine surface variation avoids a hard diagrammatic square grid on the roof.
roof_nodes = roof_tile.node_tree.nodes
tile_noise = roof_nodes.new("ShaderNodeTexNoise")
tile_noise.inputs["Scale"].default_value = 95
tile_noise.inputs["Detail"].default_value = 2
tile_bump = roof_nodes.new("ShaderNodeBump")
tile_bump.inputs["Strength"].default_value = 0.16
tile_bump.inputs["Distance"].default_value = 0.035
roof_tile.node_tree.links.new(tile_noise.outputs["Fac"], tile_bump.inputs["Height"])
roof_tile.node_tree.links.new(
    tile_bump.outputs["Normal"], roof_nodes.get("Principled BSDF").inputs["Normal"]
)


def block(name, loc, scale, mat, bevel=0.025, rotation=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.rotation_euler.z = rotation
    obj.data.materials.append(mat)
    if bevel:
        mod = obj.modifiers.new("Soft stone edges", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        obj.modifiers.new("Weighted corner normals", "WEIGHTED_NORMAL")
    return obj


def facade_point(u, depth, z, face="front"):
    if face == "front":
        return (u, -5.0 - depth, z)
    if face == "right":
        return ((5.5 if u < 0.65 else 4.2) + depth, u, z)
    if face == "left":
        return (-5.5 - depth, u, z)
    if face == "entry":
        return (u, 0.65 + depth, z)
    return (u, (5.0 if abs(u) <= 2.8 else 4.35) + depth, z)


def facade_rotation(face):
    return -math.pi / 2 if face == "right" else math.pi / 2 if face == "left" else 0


def polygon_panel(name, points, depth, mat, face="front"):
    verts = [facade_point(u, depth, z, face) for u, z in points]
    mesh = bpy.data.meshes.new(name + " mesh")
    mesh.from_pydata(verts, [], [list(range(len(verts)))])
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def arch_panel(name, u, bottom, width, height, depth, mat, face):
    spring = bottom + height * 0.66
    points = [(u - width / 2, bottom), (u + width / 2, bottom), (u + width / 2, spring)]
    for i in range(13):
        angle = math.pi * i / 12
        points.append(
            (u + math.cos(angle) * width / 2, spring + math.sin(angle) * height * 0.34)
        )
    polygon_panel(name, points, depth, mat, face)


def opening(
    u,
    z,
    width=1.05,
    height=1.65,
    balcony=False,
    face="front",
    arch=False,
    shutters=True,
    opened=False,
    is_door=False,
    transom=True,
    louver_rows=14,
):
    bottom = z - height / 2
    rotation = facade_rotation(face)
    if arch:
        arch_panel(
            "Ivory arched surround",
            u,
            bottom - 0.12,
            width + 0.28,
            height + 0.24,
            0.035,
            trim,
            face,
        )
        arch_panel("Dark arched recess", u, bottom, width, height, 0.12, shadow, face)
        arch_panel(
            "Blue arched door or window",
            u,
            bottom + 0.04,
            width * 0.78,
            height * 0.91,
            0.16,
            blue,
            face,
        )
        for du in (-width * 0.18, width * 0.18):
            p1 = facade_point(u + du, 0.18, bottom + 0.08, face)
            p2 = facade_point(u + du, 0.18, bottom + height * 0.58, face)
            curve_path("Arched panel stile", [p1, p2], trim, 0.018)
    else:
        block(
            "Deep window reveal",
            facade_point(u, 0.035, z, face),
            (width + 0.28, 0.10, height + 0.24),
            trim,
            rotation=rotation,
        )
        block(
            "Dark window recess",
            facade_point(u, 0.11, z, face),
            (width, 0.045, height),
            shadow,
            0.01,
            rotation,
        )
        # Optional louvered transom above the opening leaves.
        if transom:
            transom_height = height * 0.28
            transom_z = z + height * 0.35
            block(
                "Teal shutter transom",
                facade_point(u, 0.15, transom_z, face),
                (width * 0.94, 0.045, transom_height),
                blue,
                rotation=rotation,
            )
            for side in (-1, 1):
                for row in range(7):
                    block(
                        "Fixed transom louvre",
                        facade_point(
                            u + side * width * 0.235,
                            0.18,
                            transom_z + (row - 3) * transom_height * 0.115,
                            face,
                        ),
                        (width * 0.39, 0.04, 0.025),
                        blue_light,
                        0.003,
                        rotation,
                    )
            block(
                "Transom center mullion",
                facade_point(u, 0.19, transom_z, face),
                (0.04, 0.06, transom_height),
                blue_light,
                0.004,
                rotation,
            )
            for edge in (-1, 1):
                block(
                    "Transom frame rail",
                    facade_point(u, 0.19, transom_z + edge * transom_height / 2, face),
                    (width * 0.96, 0.06, 0.035),
                    blue_light,
                    0.004,
                    rotation,
                )
        if shutters:
            for side in (-1, 1):
                angle = math.radians(112) if opened else 0
                leaf_width, leaf_height = width * 0.48, height * 0.69
                hinge = u + side * width * 0.49
                leaf_u = hinge - side * leaf_width * math.cos(angle) / 2
                depth = 0.20 + leaf_width * math.sin(angle) / 2
                leaf_rotation = rotation + side * angle * (
                    -1 if face in ("back", "left", "entry") else 1
                )
                center = Vector(facade_point(leaf_u, depth, z - height * 0.145, face))
                block(
                    "Outward hinged teal shutter" if opened else "Closed teal shutter",
                    center,
                    (leaf_width, 0.07, leaf_height),
                    blue,
                    0.012,
                    leaf_rotation,
                )
                for row in range(louver_rows):
                    louver = block(
                        "Teal shutter louvre",
                        center
                        + Vector(
                            (
                                0,
                                0,
                                leaf_height
                                * (-0.44 + 0.88 * row / max(1, louver_rows - 1)),
                            )
                        ),
                        (leaf_width * 0.85, 0.085, 0.027),
                        blue_light,
                        0.004,
                        leaf_rotation,
                    )
                    louver.rotation_euler.x = math.radians(12)
                for edge in (-1, 1):
                    offset = (
                        Vector((math.cos(leaf_rotation), math.sin(leaf_rotation), 0))
                        * edge
                        * leaf_width
                        * 0.44
                    )
                    block(
                        "Shutter frame stile",
                        center + offset,
                        (0.045, 0.085, leaf_height),
                        blue_light,
                        0.006,
                        leaf_rotation,
                    )
        block(
            "Low doorway threshold" if is_door else "Rectangular white sill",
            facade_point(u, 0.13 if is_door else 0.19, bottom - 0.08, face),
            (
                width + (0.12 if is_door else 0.38),
                0.16 if is_door else 0.28,
                0.06 if is_door else 0.10,
            ),
            trim,
            rotation=rotation,
        )
        block(
            "White lintel keystone",
            facade_point(u, 0.13, z + height / 2 + 0.16, face),
            (0.23, 0.17, 0.26),
            trim,
            rotation=rotation,
        )
        for side in (-1, 1):
            block(
                "Outer layered window trim stile",
                facade_point(u + side * (width / 2 + 0.20), 0.025, z, face),
                (0.045, 0.055, height + 0.38),
                trim,
                0.008,
                rotation,
            )
            block(
                "Outer layered window trim rail",
                facade_point(u, 0.025, z + side * (height / 2 + 0.19), face),
                (width + 0.44, 0.055, 0.045),
                trim,
                0.008,
                rotation,
            )
    if balcony:
        curved_balcony(u, bottom - 0.10, width + 0.82, face, balcony == "iron")


def curve_path(name, points, mat, radius=0.025):
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = radius
    curve.bevel_resolution = 1
    spline = curve.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for point, coord in zip(spline.points, points):
        point.co = (*coord, 1)
    obj = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(obj)
    curve.materials.append(mat)
    return obj


def turned_spindle(u, depth, bottom, height, face):
    profile = (
        (0, 0.065),
        (0.08, 0.065),
        (0.15, 0.035),
        (0.28, 0.045),
        (0.43, 0.075),
        (0.55, 0.078),
        (0.72, 0.036),
        (0.90, 0.035),
        (1, 0.06),
    )
    verts = []
    center = Vector(facade_point(u, depth, bottom, face))
    for level, radius in profile:
        for i in range(8):
            angle = math.tau * i / 8
            verts.append(
                tuple(
                    center
                    + Vector(
                        (
                            radius * math.cos(angle),
                            radius * math.sin(angle),
                            height * level,
                        )
                    )
                )
            )
    faces = [
        (j * 8 + i, j * 8 + (i + 1) % 8, (j + 1) * 8 + (i + 1) % 8, (j + 1) * 8 + i)
        for j in range(len(profile) - 1)
        for i in range(8)
    ]
    mesh = bpy.data.meshes.new("Turned white stone spindle mesh")
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(trim)
    obj = bpy.data.objects.new("Turned white stone spindle", mesh)
    bpy.context.collection.objects.link(obj)


def curved_balcony(u, floor_z, width, face, metal=False):
    # D-shaped stone slab, with the straight edge embedded in the facade.
    arc = [
        (
            u + width / 2 * math.cos(math.pi * i / 24),
            0.15 + 0.86 * math.sin(math.pi * i / 24),
        )
        for i in range(25)
    ]
    verts = [
        facade_point(v, d, floor_z + dz, face) for dz in (-0.14, 0.04) for v, d in arc
    ]
    faces = [tuple(range(25)), tuple(reversed(range(25, 50)))]
    faces.extend((i + 25, (i + 1) % 25 + 25, (i + 1) % 25, i) for i in range(25))
    mesh = bpy.data.meshes.new("Curved balcony stone slab mesh")
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(trim)
    obj = bpy.data.objects.new("Curved balcony slab", mesh)
    bpy.context.collection.objects.link(obj)
    for z, radius in (
        (floor_z + 0.12, 0.04 if metal else 0.065),
        (floor_z + 0.91, 0.033 if metal else 0.085),
    ):
        curve_path(
            "Curved black iron rail" if metal else "Curved white stone balcony rail",
            [facade_point(v, d, z, face) for v, d in arc],
            iron if metal else trim,
            radius,
        )
    for i in range(15 if metal else 13):
        angle = math.pi * i / (14 if metal else 12)
        v, d = u + width / 2 * math.cos(angle), 0.15 + 0.86 * math.sin(angle)
        if metal:
            curve_path(
                "Black balcony upright",
                [
                    facade_point(v, d, floor_z + 0.12, face),
                    facade_point(v, d, floor_z + 0.91, face),
                ],
                iron,
                0.018,
            )
            if 0 < i < 14:
                scroll = [
                    (
                        v + 0.075 * math.cos(t * math.tau / 16),
                        d,
                        floor_z + 0.49 + 0.19 * math.sin(t * math.tau / 16),
                    )
                    for t in range(17)
                ]
                curve_path(
                    "Iron balcony oval scroll",
                    [facade_point(a, b, c, face) for a, b, c in scroll],
                    iron,
                    0.012,
                )
        else:
            turned_spindle(v, d, floor_z + 0.18, 0.66, face)
    if not metal:
        for side in (-1, 1):
            for layer in (-0.055, 0.055):
                points = [
                    facade_point(
                        u + side * width * 0.30 + layer,
                        0.11 + 0.72 * math.sin(t * math.pi / 2 / 16),
                        floor_z - 0.94 + 0.82 * (1 - math.cos(t * math.pi / 2 / 16)),
                        face,
                    )
                    for t in range(17)
                ]
                curve_path("Arched white balcony support", points, trim, 0.055)


def house_band(name, z, height, mat, overhang=0):
    # Offset street corner: rear part of the right wall is recessed, not a flat box.
    plan = [
        (-5.5, -5),
        (5.5, -5),
        (5.5, 0.65),
        (4.2, 0.65),
        (4.2, 4.35),
        (2.8, 4.35),
        (2.8, 5),
        (-2.8, 5),
        (-2.8, 4.35),
        (-5.5, 4.35),
    ]
    plan = [
        (x + math.copysign(overhang, x), y + math.copysign(overhang, y))
        for x, y in plan
    ]
    verts = [(x, y, z + dz) for dz in (-height / 2, height / 2) for x, y in plan]
    n = len(plan)
    faces = [tuple(reversed(range(n))), tuple(range(n, 2 * n))]
    faces.extend((i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n))
    mesh = bpy.data.meshes.new(name + " mesh")
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)


def hipped_roof(length, width, eave_z, rise):
    # A single ridge with four sloping faces; inset from the terrace perimeter.
    a, b = length / 2, width / 2
    ridge = a - b
    verts = [
        (-a, -b, eave_z),
        (a, -b, eave_z),
        (a, b, eave_z),
        (-a, b, eave_z),
        (-ridge, 0, eave_z + rise),
        (ridge, 0, eave_z + rise),
    ]
    faces = [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4)]
    mesh = bpy.data.meshes.new("Four slope roof mesh")
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(roof_tile)
    obj = bpy.data.objects.new("Single red hipped tile roof", mesh)
    bpy.context.collection.objects.link(obj)
    for start, end in ((0, 4), (1, 5), (2, 5), (3, 4), (4, 5)):
        curve_path(
            "White hip or ridge cap seam", [verts[start], verts[end]], trim, 0.045
        )
        delta = Vector(verts[end]) - Vector(verts[start])
        count = max(1, round(delta.length / 0.18))
        for i in range(count + 1):
            point = Vector(verts[start]) + delta * i / count + Vector((0, 0, 0.025))
            bpy.ops.mesh.primitive_uv_sphere_add(
                segments=8, ring_count=4, radius=1, location=point
            )
            cap = bpy.context.object
            cap.name = "Scalloped white ceramic hip cap"
            cap.scale = (0.071, 0.071, 0.105)
            cap.rotation_euler = delta.to_track_quat("Z", "Y").to_euler()
            cap.data.materials.append(trim)
    # Thin raised tile courses follow the roof surface, including triangular hips.
    for row in range(1, 12):
        t = row / 12
        half_x, half_y = a - b * t, b * (1 - t)
        z = eave_z + rise * t + 0.015
        curve_path(
            "Tile course",
            [
                (-half_x, -half_y, z),
                (half_x, -half_y, z),
                (half_x, half_y, z),
                (-half_x, half_y, z),
                (-half_x, -half_y, z),
            ],
            roof_rib,
            0.007,
        )
    for i in range(37):
        x = -a + 2 * a * i / 36
        top_x = max(-ridge, min(ridge, x))
        for side in (-1, 1):
            curve_path(
                "Tile runoff rib",
                [(x, side * b, eave_z + 0.025), (top_x, 0, eave_z + rise + 0.025)],
                roof_rib,
                0.0045,
            )
    for side in (-1, 1):
        for i in range(1, 13):
            y = -b + 2 * b * i / 13
            curve_path(
                "Hip tile runoff rib",
                [
                    (side * a, y, eave_z + 0.025),
                    (side * ridge, 0, eave_z + rise + 0.025),
                ],
                roof_rib,
                0.0045,
            )


def balustrade(face, start, end, base_z, depth=0.10):
    rotation = facade_rotation(face)
    center, length = (start + end) / 2, end - start
    for z, height, thickness in ((base_z, 0.16, 0.24), (base_z + 0.84, 0.14, 0.29)):
        block(
            "White balustrade rail",
            facade_point(center, depth, z, face),
            (length, thickness, height),
            trim,
            rotation=rotation,
        )
    count = max(2, round(length / 0.34))
    for i in range(count + 1):
        u = start + length * i / count
        turned_spindle(u, depth, base_z + 0.10, 0.66, face)
    for u in (start, end):
        block(
            "Balustrade end pier",
            facade_point(u, depth, base_z + 0.43, face),
            (0.28, 0.28, 0.91),
            trim,
            rotation=rotation,
        )


# Approximate photo-based proportions, not a surveyed reconstruction.
# Only the identified Prince's house; no neighboring house or glass pavilion.
house_band("Prince house with stepped street entry corner", 4.10, 7.55, wall)
for z, overhang, height in (
    (0.46, 0.20, 0.24),
    (4.05, 0.22, 0.25),
    (7.85, 0.30, 0.25),
    (8.09, 0.44, 0.18),
):
    house_band("Continuous stepped perimeter cornice", z, height, trim, overhang / 2)
house_band("Broad flat gray terrace around inset roof", 8.20, 0.10, terrace, 0.03)
block("Inset low attic block", (-0.55, 0.10, 8.48), (7.4, 6.0, 0.72), wall)
block("Attic eave fascia", (-0.55, 0.10, 8.85), (7.65, 6.25, 0.14), trim)
# Smaller, elongated roof leaves a broad flat terrace around the attic block.
roof_start = set(bpy.data.objects)
hipped_roof(7.8, 6.4, 8.94, 1.65)
for obj in set(bpy.data.objects) - roof_start:
    obj.location.x -= 0.55
    obj.location.y += 0.10

# Parapet is predominantly solid pale plaster with only short spindle sections.
for face, span in (("front", 5.5), ("back", 5.5), ("right", 4.35), ("left", 4.35)):
    cuts = [-span, -3.8, -2.55, 0.65, 1.05, 2.40, span]
    if face in ("right", "left"):
        cuts[0] = -5.0
    if face == "back":
        cuts = [-5.5, -4.7, -3.5, -2.8, -1.15, 1.15, 2.8, 3.2, 4.2]
    for index, (start, end) in enumerate(zip(cuts, cuts[1:])):
        center, length = (start + end) / 2, end - start
        lift = 0.45 if face == "back" and abs(center) < 2.8 else 0
        if lift:
            block(
                "Raised central parapet plinth",
                facade_point(center, 0.02, 8.465, face),
                (length, 0.23, lift),
                wall,
            )
        if index in (1, 4):
            balustrade(face, start, end, 8.24 + lift)
        else:
            block(
                "Solid pale yellow parapet panel",
                facade_point(center, 0.02, 8.64 + lift, face),
                (length, 0.23, 0.80),
                wall,
                rotation=facade_rotation(face),
            )
            for z in (8.26, 9.07):
                block(
                    "White solid parapet coping",
                    facade_point(center, 0.025, z + lift, face),
                    (length, 0.32, 0.12),
                    trim,
                    rotation=facade_rotation(face),
                )

# Close the perpendicular return of the notch, without a second roof wing.
block("Street notch parapet return", (4.85, 0.67, 8.64), (1.3, 0.23, 0.80), wall)
for z in (8.26, 9.07):
    block("Street notch return coping", (4.85, 0.675, z), (1.3, 0.32, 0.12), trim)
for x in (-2.8, 2.8):
    block(
        "Street central projection parapet return",
        (x, 4.675, 8.865),
        (0.23, 0.65, 1.25),
        wall,
    )
    for z in (8.26, 9.52):
        block("Street central return coping", (x, 4.675, z), (0.32, 0.65, 0.12), trim)

# full-3 LEFT house: upper bays are large / narrow / large / narrow.
for u, width, balcony in (
    (-3.55, 1.40, True),
    (-0.65, 0.72, False),
    (2.05, 1.48, True),
    (4.40, 0.62, False),
):
    opening(
        u,
        5.97,
        width,
        2.20 if balcony else 1.94,
        balcony=balcony,
        opened=True,
        is_door=balcony,
    )
# full-3 and close-4 locate wide lower openings below both stone balconies;
# shutters are displayed open, as requested, without changing those locations.
# blank plaster below the upper narrow middle bay, then the far-right door.
for u, width in ((-3.55, 1.40), (2.05, 1.48), (4.40, 0.72)):
    opening(
        u,
        1.76 if u == 4.40 else 2.05,
        width,
        2.72 if u == 4.40 else 2.14,
        opened=True,
        is_door=u == 4.40,
    )
for face, positions in (
    ("front", (-5.28, 5.28)),
    ("right", (-4.78, 0.38, 0.90, 3.98)),
    ("left", (-4.78, 3.98)),
    ("back", (-5.28, -2.60, 2.60, 3.98)),
):
    for u in positions:
        block(
            "Shallow white pilaster",
            facade_point(u, 0.055, 4.25, face),
            (0.29, 0.12, 7.20),
            trim,
            rotation=facade_rotation(face),
        )
        block(
            "Pilaster capital",
            facade_point(u, 0.12, 7.59, face),
            (0.39, 0.22, 0.18),
            trim,
            rotation=facade_rotation(face),
        )
        for row in range(18):
            block(
                "Rusticated corner pilaster course",
                facade_point(u, 0.08, 0.73 + row * 0.38, face),
                (0.38, 0.15, 0.035),
                trim,
                0.005,
                facade_rotation(face),
            )

# Perpendicular short face: narrow corners, two wider rectangular middle bays.
# Only the middle-right bay has a black curved iron balcony.
for face in ("right", "left"):
    for u, width in ((-4.02, 0.64), (-1.92, 1.38), (2.02, 1.42), (3.60, 1.20)):
        has_balcony = face == "right" and u == 2.02
        has_stone_return_balcony = face == "right" and u == 3.60
        opening(
            u,
            2.10,
            width,
            2.00,
            face=face,
            opened=True,
        )
        opening(
            u,
            5.97,
            width,
            2.20 if has_balcony else 1.98,
            face=face,
            balcony="iron"
            if has_balcony
            else True
            if has_stone_return_balcony
            else False,
            opened=True,
        )
# close-1/full-4: three tall street center bays, with two recessed side wings.
for u, width in (
    (-4.55, 0.94),
    (-3.40, 0.64),
    (-1.85, 1.28),
    (0.0, 1.10),
    (1.85, 1.28),
    (3.50, 0.72),
):
    central = abs(u) < 2.8
    opening(
        u,
        2.00 if u == 0 else 2.30,
        width,
        3.20 if u == 0 else 2.60,
        face="back",
        opened=u != 0,
        is_door=u == 0,
    )
    opening(u, 5.97, width, 2.40 if central else 1.98, face="back", opened=True)
opening(
    4.85, 2.00, 0.78, 3.20, face="entry", shutters=False, transom=False, is_door=True
)
opening(4.85, 5.88, 1.02, 2.02, face="entry", transom=False, louver_rows=6)

# Fixed inset panel below the entry window; this is not an outward balcony.
block(
    "Recessed entry baluster panel backing",
    facade_point(4.85, 0.055, 4.38, "entry"),
    (1.13, 0.055, 0.46),
    wall,
)
for z in (4.13, 4.63):
    block(
        "White entry baluster panel rail",
        facade_point(4.85, 0.105, z, "entry"),
        (1.16, 0.08, 0.055),
        trim,
    )
for spindle_index in range(5):
    turned_spindle(4.85 - 0.44 + spindle_index * 0.22, 0.12, 4.16, 0.43, "entry")

# Double-leaf teal door with short upper louvres and solid lower panels.
for side, label in ((-1, "left"), (1, "right")):
    leaf_u = 4.85 + side * 0.195
    block(
        f"Entry double louvered door {label} leaf",
        facade_point(leaf_u, 0.205, 1.97, "entry"),
        (0.375, 0.065, 3.00),
        blue,
        0.012,
    )
    for edge in (-1, 1):
        block(
            "Entry door vertical frame stile",
            facade_point(leaf_u + edge * 0.16, 0.25, 1.97, "entry"),
            (0.035, 0.045, 2.96),
            blue_light,
            0.004,
        )
    for z in (0.50, 1.12, 2.88, 3.48):
        block(
            "Entry door horizontal frame rail",
            facade_point(leaf_u, 0.25, z, "entry"),
            (0.37, 0.045, 0.04),
            blue_light,
            0.004,
        )
    block(
        "Entry door solid lower panel",
        facade_point(leaf_u, 0.255, 0.80, "entry"),
        (0.25, 0.035, 0.46),
        blue_light,
        0.006,
    )
    for z in (1.28, 1.48, 1.68, 1.88, 2.08, 2.28, 2.48, 2.68, 3.03, 3.17, 3.31):
        block(
            "Entry door horizontal louvre",
            facade_point(leaf_u, 0.27, z, "entry"),
            (0.29, 0.035, 0.035),
            blue_light,
            0.003,
        )

# Shallow single-slope metal canopy above the recessed entry door.
canopy_verts = [
    (4.00, 0.66, 4.02),
    (5.70, 0.66, 4.02),
    (5.70, 1.38, 3.84),
    (4.00, 1.38, 3.84),
]
canopy_mesh = bpy.data.meshes.new("Single-slope street canopy mesh")
canopy_mesh.from_pydata(canopy_verts, [], [(0, 1, 2, 3)])
canopy_mesh.materials.append(iron)
canopy = bpy.data.objects.new("Shallow single-slope entry canopy", canopy_mesh)
bpy.context.collection.objects.link(canopy)
for a, b in ((0, 1), (1, 2), (2, 3), (3, 0)):
    curve_path(
        "Dark iron entry canopy frame", [canopy_verts[a], canopy_verts[b]], iron, 0.035
    )
for x in (4.08, 5.62):
    curve_path(
        "Decorative iron entry canopy bracket",
        [(x, 0.72, 3.86), (x, 0.88, 3.68), (x, 1.12, 3.73), (x, 1.34, 3.82)],
        iron,
        0.035,
    )
    curve_path(
        "Scrolled iron entry canopy bracket detail",
        [
            (
                x,
                1.30 + 0.12 * math.cos(math.tau * i / 24),
                3.76 + 0.12 * math.sin(math.tau * i / 24),
            )
            for i in range(25)
        ],
        iron,
        0.018,
    )
block(
    "Dark recessed street entrance platform",
    (4.85, 0.98, 0.28),
    (1.12, 0.70, 0.24),
    iron,
)

# Small repeating plaster motifs sit between openings, rather than across them.
for face, panels in (
    ("front", ((-5.0, -4.5), (-2.65, -1.23), (0.0, 1.05), (3.05, 3.9))),
    ("right", ((-3.48, -2.85), (-1.0, 0.12), (2.98, 3.48))),
):
    for start, end in panels:
        block(
            "Upper facade patterned frieze backing",
            facade_point((start + end) / 2, 0.035, 6.86, face),
            (end - start, 0.04, 0.27),
            ornament,
            0.005,
            facade_rotation(face),
        )
        count = max(2, round((end - start) / 0.17))
        for i in range(count):
            u = start + (i + 0.5) * (end - start) / count
            points = [
                (u - 0.06, 6.86),
                (u, 6.96),
                (u + 0.06, 6.86),
                (u, 6.76),
                (u - 0.06, 6.86),
            ]
            curve_path(
                "White geometric facade frieze motif",
                [facade_point(v, 0.065, z, face) for v, z in points],
                trim,
                0.012,
            )

# Finite, restrained terracotta courtyard; no approximate gate competing with house.
block(
    "Finite terracotta diorama plinth",
    (0, -0.25, -0.08),
    (14.2, 13.8, 0.32),
    ground,
    0.10,
)
for i in range(30):
    x = -6.9 + i * 0.47
    curve_path(
        "Subtle courtyard grout", [(x, -7.1, 0.085), (x, 6.6, 0.085)], grout, 0.007
    )
for i in range(30):
    y = -7.1 + i * 0.47
    curve_path(
        "Subtle courtyard grout", [(-7.0, y, 0.085), (7.0, y, 0.085)], grout, 0.007
    )
block("Narrow far-right entry landing", (4.40, -5.32, 0.27), (1.04, 0.65, 0.28), trim)
block(
    "Narrow far-right entry lower step", (4.40, -5.77, 0.13), (1.18, 0.34, 0.13), trim
)

world = bpy.context.scene.world
world.color = (0.82, 0.86, 0.84)
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (
    0.82,
    0.86,
    0.84,
    1,
)
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.8

bpy.ops.object.light_add(type="AREA", location=(-8, -12, 18))
key = bpy.context.object
key.name = "Large soft daylight"
key.data.energy = 2200
key.data.shape = "DISK"
key.data.size = 10
key.rotation_euler = (
    (Vector((0, 0, 4)) - key.location).to_track_quat("-Z", "Y").to_euler()
)

bpy.ops.object.camera_add(location=(19, -28, 20))
camera = bpy.context.object
camera.name = "Three-quarter architectural view"
target = Vector((0, -0.35, 4.5))
camera.rotation_euler = (target - camera.location).to_track_quat("-Z", "Y").to_euler()
camera.data.type = "ORTHO"
camera.data.ortho_scale = 26.8
scene = bpy.context.scene
scene.camera = camera
# Alternate saved view exposes the recessed street entrance; beauty stays active.
bpy.ops.object.camera_add(location=(22, 23, 18))
entry_camera = bpy.context.object
entry_camera.name = "Street entry corner inspection view"
entry_camera.rotation_euler = (
    (Vector((0, 0.6, 4.5)) - entry_camera.location).to_track_quat("-Z", "Y").to_euler()
)
entry_camera.data.type = "ORTHO"
entry_camera.data.ortho_scale = 25
bpy.ops.object.light_add(type="AREA", location=(8, 12, 15))
fill = bpy.context.object
fill.name = "Soft street facade daylight"
fill.data.energy = 1500
fill.data.size = 9
fill.rotation_euler = (
    (Vector((0, 0, 4)) - fill.location).to_track_quat("-Z", "Y").to_euler()
)
scene.camera = entry_camera
scene.render.engine = "CYCLES"
scene.cycles.samples = 16
scene.cycles.device = "CPU"
scene.cycles.use_denoising = True
scene.render.resolution_x = 1200
scene.render.resolution_y = 760
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.render.film_transparent = True
scene.view_settings.view_transform = "AgX"
scene.render.filepath = str(RENDER_PATH)
scene.camera.data.lens = 50
scene.render.image_settings.color_depth = "8"
scene.render.film_transparent = True
scene.world.color = (0.91, 0.91, 0.86)

# Repeatable orthographic views for comparing the modeled planes with source photos.
inspection_views = []
for name, location, target, scale, filename in (
    (
        "Roof footprint close inspection view",
        (0, -1.5, 28),
        (0, -1.5, 7.8),
        17.5,
        "house-prince-inspection-roof.png",
    ),
    (
        "Street facade close inspection view",
        (0, 22, 8),
        (0, 4.8, 4.8),
        18.0,
        "house-prince-inspection-street.png",
    ),
    (
        "Side facade balcony inspection view",
        (18, -1.0, 9),
        (4.8, -1.0, 4.8),
        15.0,
        "house-prince-inspection-side.png",
    ),
    (
        "Curved stone balcony support inspection view",
        (12, 4.4, 9),
        (4.2, 3.6, 5.0),
        8.5,
        "house-prince-inspection-balcony.png",
    ),
    (
        "Recessed entry close inspection view",
        (13, 5.5, 6.2),
        (4.85, 0.9, 3.6),
        8.0,
        "house-prince-inspection-entry.png",
    ),
):
    bpy.ops.object.camera_add(location=location)
    inspection_camera = bpy.context.object
    inspection_camera.name = name
    inspection_camera.rotation_euler = (
        (Vector(target) - inspection_camera.location)
        .to_track_quat("-Z", "Y")
        .to_euler()
    )
    inspection_camera.data.type = "ORTHO"
    inspection_camera.data.ortho_scale = scale
    inspection_views.append((inspection_camera, ASSET_DIR / filename))

# Validate the stepped shell and the approved recessed-entry features in Blender.
house_body = bpy.data.objects.get("Prince house with stepped street entry corner")
assert house_body is not None and house_body.type == "MESH", (
    "Missing stepped house body mesh"
)
expected_notch = {(4.2, 0.65), (4.2, 4.35), (2.8, 4.35)}
body_xy = {
    (round(vertex.co.x, 2), round(vertex.co.y, 2))
    for vertex in house_body.data.vertices
}
assert expected_notch.issubset(body_xy), "Stepped entry notch vertices changed"
edge_uses = {}
for polygon in house_body.data.polygons:
    for edge_key in polygon.edge_keys:
        key = tuple(sorted(edge_key))
        edge_uses[key] = edge_uses.get(key, 0) + 1
assert edge_uses and all(count == 2 for count in edge_uses.values()), (
    "House body shell is not closed"
)
required_objects = (
    "Shallow single-slope entry canopy",
    "Entry double louvered door left leaf",
    "Entry double louvered door right leaf",
    "Recessed entry baluster panel backing",
    "Decorative iron entry canopy bracket",
)
assert all(bpy.data.objects.get(name) is not None for name in required_objects), (
    "Entry detail validation failed"
)
assert len(inspection_views) == 5, "Expected five repeatable inspection cameras"
print(
    "House geometry checks passed: "
    f"{len(body_xy)} shell plan vertices, {len(edge_uses)} closed edges, "
    f"{len(inspection_views)} inspection cameras"
)

bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_PATH))
bpy.context.scene.camera = entry_camera
scene.render.filepath = str(RENDER_PATH)
bpy.ops.render.render(write_still=True)
scene.camera = camera
scene.render.filepath = str(ASSET_DIR / "house-prince-courtyard.png")
bpy.ops.render.render(write_still=True)
scene.render.resolution_x = 900
scene.render.resolution_y = 570
scene.cycles.samples = 8
for inspection_camera, output_path in inspection_views:
    scene.camera = inspection_camera
    scene.render.filepath = str(output_path)
    bpy.ops.render.render(write_still=True)
    assert output_path.is_file(), f"Missing inspection render: {output_path}"
scene.camera = entry_camera
print(f"Saved editable Blender scene: {BLEND_PATH}")
print(f"Rendered house asset: {RENDER_PATH}")
