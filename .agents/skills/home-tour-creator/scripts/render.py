"""Render a packed, metric Blender scene to a self-contained static tour folder."""
import argparse
import base64
import hashlib
import json
import math
import os
from pathlib import Path
import re
import shutil
import sys

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from wallcheck import audit

ASSETS = Path(__file__).resolve().parents[1] / "assets"


def digest(data):
    return hashlib.sha256(data).hexdigest()


def write(path, data):
    tmp = path.with_name(path.name + ".part")
    tmp.write_bytes(data)
    os.replace(tmp, path)


def identifier(value):
    if not isinstance(value, str) or not re.fullmatch("[a-zA-Z0-9_-]+", value):
        raise ValueError(f"Use a unique ASCII id for {value!r}")
    return value


def indexed(rows):
    ids = {identifier(row["id"]) for row in rows}
    if not rows or len(ids) != len(rows):
        raise ValueError("Expected a nonempty list of unique ids")
    return ids


def material_color(mat):
    if not mat:
        return (0.65, 0.65, 0.65)
    if "tour_rgb" in mat:
        return mat["tour_rgb"][:3]
    if mat.node_tree:
        node = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if node:
            return node.inputs["Base Color"].default_value[:3]
    return mat.diffuse_color[:3]


def mesh_bytes():
    # Geometry is baked from evaluated Blender objects, including linked instances.
    graph = bpy.context.evaluated_depsgraph_get()
    buffers = []
    bounds = []
    for instance in graph.object_instances:
        obj = instance.object
        if obj.hide_render or not instance.show_self or not obj.visible_camera:
            continue
        if obj.type not in {"MESH", "CURVE", "SURFACE", "FONT", "META"}:
            continue
        mesh = obj.to_mesh()
        try:
            mesh.calc_loop_triangles()
            n = len(mesh.loop_triangles)
            if not n:
                continue
            coords = np.empty(3 * len(mesh.vertices), dtype=np.float32)
            triangles = np.empty(3 * n, dtype=np.int32)
            slots = np.empty(n, dtype=np.int32)
            mesh.vertices.foreach_get("co", coords)
            mesh.loop_triangles.foreach_get("vertices", triangles)
            mesh.loop_triangles.foreach_get("material_index", slots)
            matrix = np.array(instance.matrix_world, dtype=np.float32)
            xyz = coords.reshape(-1, 3) @ matrix[:3, :3].T + matrix[:3, 3]
            if not np.isfinite(xyz).all():
                raise ValueError(obj.name + " has invalid coordinates")
            xyz = xyz[:, [0, 2, 1]]
            xyz[:, 2] *= -1
            if not obj.get("tour_exterior"):
                bounds.extend([xyz.min(axis=0), xyz.max(axis=0)])
            colors = [material_color(slot.material) for slot in obj.material_slots]
            palette = np.array(colors or [material_color(None)], dtype=np.float32)
            if np.linalg.det(matrix[:3, :3]) < 0:
                triangles = triangles.reshape(-1, 3)[:, ::-1].reshape(-1)
            tile = np.empty((n * 3, 6), dtype="<f4")
            tile[:, :3] = xyz[triangles]
            baked = mesh.color_attributes.get("tour_bake")
            if baked:
                if baked.domain != "POINT":
                    raise ValueError(obj.name + " requires POINT domain for tour_bake")
                array = np.empty(4*len(mesh.vertices),dtype=np.float32)
                baked.data.foreach_get("color",array)
                tile[:, 3:] = array.reshape(-1,4)[triangles,:3]
            else:
                tile[:, 3:] = np.repeat(palette[slots], 3, axis=0)
            buffers.append(tile.tobytes())
        finally:
            obj.to_mesh_clear()
    if not bounds:
        raise ValueError("No interior mesh in the active view layer")
    return b"".join(buffers), [np.min(bounds, axis=0).tolist(), np.max(bounds, axis=0).tolist()]


def render(scene, camera, station, panorama, quality, destination):
    x, y, height = station["at"]
    camera.location = (x / 1000, -y / 1000, height / 1000)
    yaw = 0 if panorama else math.radians(station["yaw"])
    pitch = 0 if panorama else math.radians(station.get("pitch", 0))
    camera.rotation_euler = (math.pi / 2 + pitch, 0, -yaw)
    settings = scene.render
    if panorama:
        camera.data.type = "PANO"
        camera.data.panorama_type = "EQUIRECTANGULAR"
        width = quality["panorama"]
        height = width // 2
    else:
        camera.data.type = "PERSP"
        camera.data.sensor_fit = "HORIZONTAL"
        camera.data.angle = math.radians(station["hfov"])
        width, height = quality["still"]
    settings.resolution_x = width
    settings.resolution_y = height
    settings.filepath = str(destination)
    bpy.context.view_layer.update()
    matrix = [list(row) for row in camera.matrix_world]
    if "FINISHED" not in bpy.ops.render.render(write_still=True):
        raise RuntimeError(f"Render failed at {station['id']}")
    data = destination.read_bytes()
    key = digest(data)
    name = key[:32] + ".jpg"
    os.replace(destination, destination.parent / name)
    if panorama:
        write(destination.parent/(name+".js"), b'loadPano("' + key.encode() + b'","' +
              base64.b64encode(data) + b'");')
    return dict(file=name, sha256=key, size=[width, height], camera=matrix,
                projection=camera.data.type, lens=None if panorama else camera.data.angle_x)


def export(config, target, draft):
    config = config.resolve()
    spec = json.loads(config.read_text(encoding="utf-8"))
    blend = (config.parent / spec["model"]).resolve()
    stations = spec["stations"]
    ids = indexed(stations)
    indexed(spec["states"])
    for s in stations:
        if not set(s.get("links", [])) <= ids or not 1 < s["hfov"] < 170:
            raise ValueError(s["id"] + " has invalid links or lens")
        if len(s["at"]) != 3 or not all(math.isfinite(v) for v in s["at"] + [s["yaw"], s.get("pitch", 0)]):
            raise ValueError(s["id"] + " has invalid pose")
    quality = {"still": [1920, 1280], "panorama": 4096, "samples": 128}
    quality.update(spec.get("quality", {}))
    if draft:
        quality = {"still": [600, 400], "panorama": 1200, "samples": 3}
    if quality["panorama"] % 2 or min(*quality["still"], quality["samples"], quality["panorama"]) <= 0:
        raise ValueError("Invalid image dimensions or sample count")
    bpy.ops.wm.open_mainfile(filepath=str(blend), load_ui=False, use_scripts=False)
    scene = bpy.context.scene
    if scene.get("tour_blockout") and not draft:
        raise ValueError("Review and finish the Blender model before a final export")
    if abs(scene.unit_settings.scale_length - 1) > 1e-6:
        raise ValueError("Use a metric file with 1 Blender unit = 1 m")
    if any(lib for lib in bpy.data.libraries if not lib.packed_file):
        raise ValueError("Pack linked Blender libraries first")
    for im in bpy.data.images:
        if im.source in {"FILE", "TILED"} and im.users and not im.packed_file:
            raise ValueError(f"Pack {im.name} in the model first")
    if scene.timeline_markers and any(m.camera for m in scene.timeline_markers):
        raise ValueError("Remove timeline camera overrides from the tour copy")
    camera = bpy.data.objects.new("Tour camera", bpy.data.cameras.new("Tour lens"))
    camera.data.clip_start = 0.01
    camera.data.clip_end = spec.get("far", 3000)
    scene.collection.objects.link(camera)
    scene.camera = camera
    settings = scene.render
    settings.engine = "CYCLES"
    scene.cycles.samples = quality["samples"]
    scene.cycles.use_denoising = True
    settings.resolution_percentage = 100
    settings.pixel_aspect_x = settings.pixel_aspect_y = 1
    settings.use_border = settings.use_compositing = settings.use_sequencer = False
    settings.use_motion_blur = settings.film_transparent = False
    settings.image_settings.file_format = "JPEG"
    settings.image_settings.quality = 96
    settings.image_settings.color_mode = "RGB"
    settings.use_file_extension = True
    target.mkdir(parents=True, exist_ok=True)
    if (target / "index.html").exists() and not (target / "tour.json").exists():
        raise FileExistsError("Use a dedicated tour directory")
    db = dict(title=spec["title"], draft=draft, quality=quality,
              model=digest(blend.read_bytes()), config=digest(config.read_bytes()),
              stations=stations, states=[], cut=spec.get("cut", 1250),
              services=spec.get("services", []))
    for item in db["services"]:
        if item["station"] not in ids:
            raise ValueError("Unknown service station")
        if item.get("sheet"):
            src = (config.parent / item["sheet"]).resolve()
            if src.suffix.lower() not in (".png", ".jpg", ".jpeg", ".webp"):
                raise ValueError("Use an image sheet for in-page service details")
            data = src.read_bytes()
            item["sheet"] = digest(data)[:32] + src.suffix.lower()
            write(target / item["sheet"], data)
    plan = None
    if spec.get("plan"):
        raw_plan = (config.parent / spec["plan"]).read_bytes()
        db["plan"] = digest(raw_plan)
        plan = json.loads(raw_plan)
    layouts = {}
    for state in spec["states"]:
        scene.frame_set(state["frame"])
        bpy.context.view_layer.update()
        report = audit(plan) if plan else None
        binary, bounds = mesh_bytes()
        coords = np.frombuffer(binary, dtype="<f4").reshape(-1, 6)[:, :3]
        shape = digest(coords.tobytes())
        key = state.get("layout", "default")
        if layouts.setdefault(key, shape) != shape:
            raise ValueError("Unexpected geometry change within layout " + key)
        sha = digest(binary)
        filename = sha[:32] + ".js"
        write(target / filename, b'loadMesh("' + sha.encode() + b'","' + base64.b64encode(binary) + b'");')
        lights = []
        for inst in bpy.context.evaluated_depsgraph_get().object_instances:
            obj = inst.object
            if obj.type != "LIGHT" or obj.hide_render or obj.data.energy <= 0:
                continue
            lamp = obj.data
            x, y, h = inst.matrix_world.translation
            dx, dy, dz = -inst.matrix_world.col[2].xyz
            lights.append(dict(type=lamp.type, rgb=list(lamp.color), energy=lamp.energy,
                               pos=[x,h,-y], direction=[dx,dz,-dy], cone=getattr(lamp, "spot_size", 0)))
        record = dict(state, lights=lights, wallAudit=report, shape=shape, mesh=filename, geometry=sha, bounds=bounds, shots={})
        db["states"].append(record)
        for station in stations:
            pair = {}
            for mode in ("still", "pano"):
                pair[mode] = render(scene, camera, station, mode == "pano", quality, target / "_render.jpg")
            record["shots"][station["id"]] = pair
        if digest(mesh_bytes()[0]) != sha:
            raise ValueError("Geometry changed during rendering. Freeze simulation and modifiers.")
    for name in ["three.min.js", "THREE-LICENSE.txt", "viewer.js", "tour.css"]:
        shutil.copyfile(ASSETS / name, target / name)
    payload = json.dumps(db, ensure_ascii=False, allow_nan=False, separators=(",", ":")).replace("<", "\\u003c")
    html = (ASSETS / "index.html").read_text(encoding="utf-8").replace("__TOUR_DATA__", payload)
    write(target / "tour.json", payload.encode())
    write(target / "index.html", html.encode())
    print(target / "index.html")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("config", type=Path)
    parser.add_argument("target", type=Path)
    parser.add_argument("--draft", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else None)
    export(args.config, args.target.resolve(), args.draft)
