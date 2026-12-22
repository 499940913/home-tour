"""Sample a local reference video and record decoded timestamps for evidence review."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import re
import subprocess


def extract(source, dest, interval, count):
    if not math.isfinite(interval) or interval <= 0 or count < 1:
        raise ValueError("Expected a positive time step and frame count")
    source = source.resolve(strict=True)
    dest.mkdir(parents=True, exist_ok=False)
    filters = (f"select=isnan(prev_selected_t)+gte(t-prev_selected_t\\,{interval}),"
               "scale=min(1600\\,iw):-2,showinfo")
    command = ["ffmpeg", "-nostdin", "-hide_banner", "-nostats", "-n", "-i", str(source),
               "-map", "0:v:0", "-an", "-sn", "-vf", filters, "-fps_mode", "vfr",
               "-frames:v", str(count), "-q:v", "2", str(dest/"frame-%04d.jpg")]
    proc = subprocess.run(command, stderr=subprocess.PIPE)
    log = proc.stderr.decode("utf-8", errors="replace")
    if proc.returncode:
        raise RuntimeError(log[-1400:])
    times = [float(v) for v in re.findall(r"showinfo[^\n]*\bn:\s*\d+[^\n]*pts_time:\s*([-+.\deE]+)", log)]
    records = []
    for i, path in enumerate(sorted(dest.glob("frame-*.jpg"))):
        records.append(dict(file=path.name, seconds=times[i]))
    if not records:
        raise ValueError("No video frames decoded")
    with source.open("rb") as stream:
        data = dict(source=source.name, sha256=hashlib.file_digest(stream,"sha256").hexdigest(),
                    frames=records)
    (dest/"timestamps.json").write_text(json.dumps(data, ensure_ascii=False, indent=2),encoding="utf-8")
    print(len(records), "frames", dest/"timestamps.json")


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("source", type=Path)
    p.add_argument("folder", type=Path)
    p.add_argument("--interval", type=float, default=3)
    p.add_argument("--count", type=int, default=40)
    args = p.parse_args()
    extract(args.source, args.folder, args.interval, args.count)
