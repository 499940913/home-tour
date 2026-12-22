"""Create a dimensioned Blender blockout from a reconciled HouseSpec and floor contour."""
import argparse
import json
import math
from pathlib import Path
import sys
import bpy


def material(label, color):
    mat = bpy.data.materials.new(label)
    mat.diffuse_color = (*color, 1)
    return mat


def box(name, x, y, bottom, width, depth, top, angle, mat):
    if top == bottom or width == 0:
        return
    if top < bottom or min(width, depth) <= 0:
        raise ValueError(name + " has invalid dimensions")
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x / 1000, -y / 1000, (bottom+top)/2000))
    obj = bpy.context.object
    obj.name = name
    obj.scale = (width/1000, depth/1000, (top-bottom)/1000)
    obj.rotation_euler.z = -angle
    obj.data.materials.append(mat)
    return obj


def wall_segments(wall, height, mat):
    ax, ay = wall["a"]
    bx, by = wall["b"]
    length = math.hypot(bx-ax, by-ay)
    if not length or wall.get("flush", "C") != "C":
        raise ValueError("Resolve zero-length or offset wall " + wall["id"])
    angle = math.atan2(by-ay, bx-ax)

    def piece(start, end, bottom, top):
        t = (start+end)/2/length
        solid = box(wall["id"], ax+(bx-ax)*t, ay+(by-ay)*t, bottom,
            end-start, wall["t"], top, angle, mat)
        if solid:
            solid["tour_wall_id"] = wall["id"]

    def distance(value):
        if ax == bx:
            return (value-ay) * (1 if by > ay else -1)
        if ay == by:
            return (value-ax) * (1 if bx > ax else -1)
        return value

    holes = []
    for opening in wall.get("openings", []):
        low, high = sorted(distance(opening[k]) for k in ("from", "to"))
        if "head" not in opening or ("window" in opening["type"].lower() and "sill" not in opening):
            raise ValueError(wall["id"] + " needs verified or documented sill/head heights")
        holes.append((low,high,opening.get("sill",0),opening["head"]))
    cursor = 0
    for low, high, sill, head in sorted(holes):
        if not (cursor <= low < high <= length and 0 <= sill < head <= height):
            raise ValueError(wall["id"] + " has an overlapping or invalid opening")
        piece(cursor,low,0,height)
        piece(low,high,0,sill)
        piece(low,high,head,height)
        cursor = high
    piece(cursor,length,0,height)


def build(spec, output):
    model = json.loads(spec.read_text(encoding="utf-8"))
    if output.exists():
        raise FileExistsError(output)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene["tour_blockout"] = True
    paint = material("Plaster", (.74,.70,.62))
    floor = material("Floor", (.4,.33,.27))
    for i, outline in enumerate(model["floorPolygons"]):
        mesh = bpy.data.meshes.new("Floor")
        vertices = [(x/1000,-y/1000,0) for x,y in outline]
        area = sum(v[0]*w[1]-w[0]*v[1] for v,w in zip(vertices,vertices[1:]+vertices[:1]))
        if not area:
            raise ValueError("Degenerate floor polygon")
        mesh.from_pydata(vertices if area>0 else vertices[::-1], [], [list(range(len(vertices)))])
        obj = bpy.data.objects.new(f"Floor {i}",mesh)
        scene.collection.objects.link(obj)
        mesh.materials.append(floor)
    for i, wall in enumerate(model["walls"]):
        wall_segments(dict({"id":f"wall-{i}"}, **wall), model["height"], paint)
    for i,item in enumerate(model.get("volumes", [])):
        bottom = item.get("z",0)
        color = material(item["id"], item["rgb"])
        box(item["id"], *item["at"], bottom, item["w"], item["d"], bottom+item["h"],
            math.radians(item.get("rot",0)), color)
    for i, item in enumerate(model.get("lights", [])):
        x,y,h = item["at"]
        bpy.ops.object.light_add(type="AREA", location=(x/1000,-y/1000,h/1000))
        lamp = bpy.context.object
        lamp.name = item["id"]
        lamp.data.size = item["width"]/1000
        for frame, watts in enumerate(item["watts"], 1):
            lamp.data.energy = watts
            lamp.data.keyframe_insert(data_path="energy",frame=frame)
    scene.world = bpy.data.worlds.new("Sky")
    scene.world.color = tuple(model.get("world", [.65,.70,.8]))
    output.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(output.resolve()))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("spec", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else None)
    build(args.spec, args.output)
