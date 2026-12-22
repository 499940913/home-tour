"""Build a private disposable two-state sample outside tracked project files."""
import argparse
from pathlib import Path
import shutil
import subprocess
import sys

SKILL = Path(__file__).resolve().parents[1]/".agents/skills/home-tour-creator"


def run(name, *args):
    subprocess.run([sys.executable,"-B",str(SKILL/"scripts"/(name+".py")),*args],check=True)


def demo(folder):
    folder.mkdir(parents=True,exist_ok=False)
    for name in ("shell.json","tour.json"):
        shutil.copyfile(SKILL/"references"/name,folder/name)
    run("shell",folder/"shell.json",folder/"room.blend")
    run("render",folder/"tour.json",folder/"site","--draft")
    run("verify",folder/"tour.json",folder/"site","--allow-draft")
    print("Open",folder/"site/index.html")


if __name__ == "__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("folder",type=Path)
    demo(parser.parse_args().folder.resolve())
