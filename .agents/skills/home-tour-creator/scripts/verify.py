"""Verify an exported tour against the source manifest, projections, assets and poses."""
import argparse
import base64
import hashlib
import json
import math
from pathlib import Path
import numpy as np
from PIL import Image


def check(ok, message):
    if not ok:
        raise ValueError(message)


def sha(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def expected_pose(station, pano):
    yaw = math.radians(0 if pano else station["yaw"])
    a = math.pi/2 + math.radians(0 if pano else station.get("pitch", 0))
    c, s, u, v = math.cos(yaw), math.sin(yaw), math.cos(a), math.sin(a)
    x, y, h = np.array(station["at"]) / 1000
    return np.array([[c, s*u, -s*v, x], [-s, c*u, -c*v, -y],
                     [0, v, u, h], [0, 0, 0, 1]])


def reproject(folder, pair):
    """Reproject the equirectangular image for testing only. Never use this as a deliverable."""
    shot, pano = pair["still"], pair["pano"]
    width, height = shot["size"]
    w = min(256, width)
    h = max(1, round(w*height/width))
    yy, xx = np.mgrid[0:h, 0:w]
    f = 0.5*w / math.tan(shot["lens"]/2)
    rays = np.stack([(xx+.5-w/2)/f, (h/2-.5-yy)/f, -np.ones_like(xx)], axis=-1)
    rays /= np.linalg.norm(rays, axis=2, keepdims=True)
    rays = rays @ np.array(shot["camera"])[:3,:3].T @ np.array(pano["camera"])[:3,:3]
    x,y,z = rays.transpose(2,0,1)
    with Image.open(folder/shot["file"]) as im:
        original = np.asarray(im.convert("RGB").resize((w,h)), dtype=float)
    with Image.open(folder/pano["file"]) as im:
        u = ((.5 + np.arctan2(x, -z)/(2*math.pi))*im.width).astype(int) % im.width
        v = ((.5 - np.arcsin(np.clip(y,-1,1))/math.pi)*im.height).astype(int).clip(0,im.height-1)
        predicted = np.asarray(im.convert("RGB"))[v,u]
    diff = np.abs(original - predicted).mean(axis=-1)/255
    return float(diff.mean()), float(np.quantile(diff, .95))


def verify(config, folder, allow_draft, limit):
    source = json.loads(config.read_bytes())
    data = (folder/"tour.json").read_bytes()
    db = json.loads(data)
    check(not db["draft"] or allow_draft, "Draft renders are not a release. Use --allow-draft for tests")
    check(db["model"] == sha(config.parent/source["model"]), "Model changed")
    check(db["config"] == sha(config), "Configuration changed")
    check(db["title"] == source["title"] and db["stations"] == source["stations"], "Camera list drift")
    check(db["cut"] == source.get("cut", 1250), "Plan cut mismatch")
    assets = Path(__file__).resolve().parents[1]/"assets"
    html = (assets/"index.html").read_text(encoding="utf-8").replace("__TOUR_DATA__", data.decode())
    check((folder/"index.html").read_text(encoding="utf-8") == html, "Viewer has a different manifest or template")
    for name in ["three.min.js", "viewer.js", "tour.css", "THREE-LICENSE.txt"]:
        check(sha(folder/name) == sha(assets/name), "Stale asset " + name)
    wanted = source.get("services", [])
    for item in wanted:
        if item.get("sheet"):
            src = config.parent/item["sheet"]
            key = sha(src)
            item["sheet"] = key[:32] + src.suffix.lower()
            check(sha(folder/item["sheet"]) == key, "Wrong service sheet")
    check(db["services"] == wanted, "Service point mismatch")
    check(len(source["states"]) == len(db["states"]), "Missing states")
    quality = {"still":[1920,1280], "panorama":4096, "samples":128}
    quality.update(source.get("quality", {}))
    if not db["draft"]:
        check(quality == db["quality"], "Production settings changed")
    quality = db["quality"]
    if source.get("plan"):
        check(db["plan"] == sha(config.parent/source["plan"]), "Plan changed")
    meshes, errors, shapes, layouts = {}, [], {}, {}
    for state, target in zip(db["states"], source["states"]):
        tag = state["id"]
        check(all(state[k] == v for k,v in target.items()), "Wrong frame or state " + tag)
        check(set(state["shots"]) == {s["id"] for s in db["stations"]}, "Incomplete station set " + tag)
        mesh = state["geometry"]
        check(state["mesh"] == mesh[:32]+".js", "Wrong mesh path")
        if mesh not in meshes:
            payload = (folder/state["mesh"]).read_bytes()
            prefix = b'loadMesh("' + mesh.encode() + b'","'
            check(payload.startswith(prefix) and payload.endswith(b'");'), "Invalid mesh script")
            raw = base64.b64decode(payload[len(prefix):-3], validate=True)
            check(hashlib.sha256(raw).hexdigest() == mesh, "Changed geometry " + tag)
            check(len(raw) and len(raw)%72 == 0, "Invalid triangle buffer")
            coords = np.frombuffer(raw, dtype="<f4").reshape(-1,6)
            check(np.isfinite(coords).all(), "Invalid coordinates")
            extent = np.stack((coords[:,:3].min(axis=0), coords[:,:3].max(axis=0)))
            b = np.array(state["bounds"])
            check(np.all(b[0]<=b[1]) and np.all(b[0]>=extent[0]-1e-5) and
                  np.all(b[1]<=extent[1]+1e-5), "Inconsistent bounds")
            shapes[mesh] = hashlib.sha256(coords[:,:3].tobytes()).hexdigest()
            meshes[mesh] = state["bounds"]
            del payload, raw, coords
        check(meshes[mesh] == state["bounds"], "Bounds drift")
        check(state["shape"] == shapes[mesh] == layouts.setdefault(state.get("layout","default"), shapes[mesh]),
              "Unexpected mesh motion " + tag)
        if source.get("plan"):
            report = state["wallAudit"]
            check(report["walls"] and report["rays"] and report["maxFaceErrorMM"] <= 2, "Wall mismatch " + tag)
        for station in db["stations"]:
            label = tag + "/" + station["id"]
            pair = state["shots"][station["id"]]
            for mode in ("still", "pano"):
                shot = pair[mode]
                pano = mode=="pano"
                check(shot["projection"] == ("PANO" if pano else "PERSP"), "Projection " + label)
                check(np.allclose(shot["camera"], expected_pose(station,pano), atol=2e-6,rtol=1e-7),
                      "Pose drift " + label)
                check(shot["lens"] is None if pano else
                      abs(math.radians(station["hfov"])-shot["lens"])<1e-5, "Lens " + label)
                size = [quality["panorama"],quality["panorama"]//2] if pano else quality["still"]
                check(shot["file"] == shot["sha256"][:32]+".jpg" and sha(folder/shot["file"]) == shot["sha256"],
                      "Corrupt image " + label)
                if pano:
                    img = folder/shot["file"]
                    expected = b'loadPano("' + shot["sha256"].encode() + b'","' + base64.b64encode(img.read_bytes()) + b'");'
                    check((folder/(shot["file"]+".js")).read_bytes()==expected, "Offline image mismatch " + label)
                with Image.open(folder/shot["file"]) as im:
                    check(list(im.size)==size==shot["size"], "Resolution " + label)
            mean,p95 = reproject(folder, pair)
            errors.append(mean)
            print(f"{label}  MAE {mean:.4f}  p95 {p95:.4f}")
            check(mean<=limit and p95<=min(1, 4*limit), "Inspect image alignment at " + label)
    print(f"Verified {len(errors)} pairs, {len(meshes)} meshes. Max MAE {max(errors):.4f}")


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("config", type=Path)
    p.add_argument("folder", type=Path)
    p.add_argument("--allow-draft", action="store_true")
    p.add_argument("--max-mae", type=float, default=0.045)
    args = p.parse_args()
    verify(args.config, args.folder, args.allow_draft, args.max_mae)
