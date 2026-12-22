"""Assemble the full interactive viewer with a trusted, external compatible project DB."""
import argparse
import json
from pathlib import Path
import subprocess

HERE = Path(__file__).resolve().parent
LIB = HERE.parent/".agents/skills/home-tour-creator/assets"
MODULES = """state lenspose engine icons plan registration systems album joinery entrywall luminaires
             finishes app film hingeline vanity laundry corner panels courses sunplan sectionview
             dimensions caliper studio-link controls""".split()
STYLES = "app album dimensions entrywall corner".split()


def read(filename):
    return (HERE/filename).read_text(encoding="utf-8")


def brief(value):
    return json.dumps(value, separators=(",", ":"), ensure_ascii=False, allow_nan=False).replace("<", "\\u003c")


def program(db):
    lines = ["const DB="+brief(db)+";"]
    for name in MODULES:
        src = read(name+".js")
        if name=="engine":
            for tag, ext in [("VERTEX","vert"),("FRAGMENT","frag")]:
                src = src.replace("/*"+tag+"*/",brief(read("house."+ext)))
        lines.append(src)
    result = "\n".join(lines)
    if "</script" in result.lower():
        raise ValueError("Invalid script boundary")
    subprocess.run(["node","--check"], input=result.encode(), check=True)
    return result


def build(source, dest):
    raw = source.read_text(encoding="utf-8")
    if source.suffix.lower() in (".html",".htm"):
        db = json.JSONDecoder().raw_decode(raw.split("const DB=",1)[1])[0]
    else:
        db = json.loads(raw)
    missing = {"rooms","frames","parts","printSpecs","mesh","beauty","textures","thumbs","geo"} - db.keys()
    if missing:
        raise ValueError("Full viewer DB required. Missing "+str(sorted(missing)))
    css = "\n".join(read(name+".css") for name in STYLES)
    library = ("/*\n"+(LIB/"THREE-LICENSE.txt").read_text(encoding="utf-8")+"*/\n"+
               (LIB/"three.min.js").read_text(encoding="utf-8"))
    body = read("app.html").replace("/*CSS*/",css).replace("/*THREE*/",library)
    body = body.replace("<!--ASSETS-->","").replace("/*APP*/",program(db))
    dest.parent.mkdir(parents=True,exist_ok=True)
    with dest.open("xb") as out:
        out.write(body.encode("utf-8"))
    print(dest, len(db["rooms"]), "stations. Keep the original relative asset folders.")


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("source",nargs="?",type=Path)
    p.add_argument("dest",nargs="?",type=Path)
    p.add_argument("--check",action="store_true")
    args = p.parse_args()
    if args.check:
        program({})
        print(len(MODULES),"modules parsed")
    elif args.source and args.dest:
        build(args.source,args.dest)
    else:
        p.error("use --check or specify source and dest")
