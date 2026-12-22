"""Sample tagged wall solids against independent millimetre plan lines and holes in Blender."""
import math
import bpy
from mathutils.bvhtree import BVHTree


def samples(edges, tolerance):
    result = set()
    for lo, hi in zip(edges, edges[1:]):
        if hi <= lo:
            continue
        result.add((lo+hi)/2)
        if hi-lo > 2*tolerance:
            result.update((lo+tolerance, hi-tolerance))
        count = math.ceil((hi-lo)/250)
        result.update(lo+i*(hi-lo)/count for i in range(1,count))
    return sorted(result)


def audit(plan, tolerance=2.0):
    tagged = {}
    for instance in bpy.context.evaluated_depsgraph_get().object_instances:
        obj = instance.object
        key = obj.get("tour_wall_id")
        if key is None or obj.hide_render or not obj.visible_camera or not instance.show_self:
            continue
        vertices, polygons = tagged.setdefault(key, ([], []))
        m = obj.to_mesh()
        try:
            start = len(vertices)
            vertices.extend(instance.matrix_world @ v.co for v in m.vertices)
            polygons.extend([start+i for i in f.vertices] for f in m.polygons)
        finally:
            obj.to_mesh_clear()
    walls = {wall.get("id", f"wall-{i}"):wall for i,wall in enumerate(plan["walls"])}
    if len(walls) != len(plan["walls"]) or not walls or walls.keys() != tagged.keys():
        raise ValueError(f"Duplicate, missing or extra walls. Check tour_wall_id {walls.keys() ^ tagged.keys()}")
    n = 0
    worst = 0
    for key, wall in walls.items():
        tree = BVHTree.FromPolygons(*tagged[key])
        ax, ay = wall["a"]
        bx, by = wall["b"]
        length = math.hypot(bx-ax, by-ay)
        ux, uy = (bx-ax)/length, (by-ay)/length
        half = wall["t"]/2
        high = plan["height"]
        def offset(val):
            if ax == bx:
                return (val-ay)*uy
            if ay == by:
                return (val-ax)*ux
            return val
        holes = []
        cuts = {0, length}
        levels = {0, high}
        for hole in wall.get("openings", []):
            lo, hi = sorted(offset(hole[c]) for c in ("from","to"))
            sill, head = hole.get("sill",0), hole["head"]
            holes.append((lo,hi,sill,head))
            cuts.update([lo,hi])
            levels.update([sill,head])
        # Probe just outside each end and across both faces, including reveals.
        for u in [-tolerance, *samples(sorted(cuts),tolerance), length+tolerance]:
            for z in [*samples(sorted(levels),tolerance), high+tolerance]:
                solid = 0 <= u <= length and z <= high and not any(
                    lo<u<hi and sill<z<head for lo,hi,sill,head in holes)
                for side in (1,-1):
                    dx,dy = -uy*side, ux*side
                    dist = half + 100
                    start = ((ax+u*ux-dist*dx)/1000, -(ay+u*uy-dist*dy)/1000,z/1000)
                    hit = tree.ray_cast(start,(dx,-dy,0),2*dist/1000)[3]
                    n += 1
                    if (hit is not None) != solid:
                        raise ValueError(f"{key} at {u:.1f}, {z:.1f} mm expected solid={solid} in frame {bpy.context.scene.frame_current}")
                    if solid:
                        error = abs(hit*1000 - 100)
                        if error>tolerance:
                            raise ValueError(f"{key} at {u:.1f}, {z:.1f} mm face offset {error:.2f} mm")
                        worst = max(worst,error)
    return dict(walls=len(walls), rays=n, maxFaceErrorMM=worst, toleranceMM=tolerance)
