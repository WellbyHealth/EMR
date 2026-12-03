"""Copy brand/tokens.css to where each product reads it, and write tokens.json for tools.
Usage: python3 brand/sync.py   (the website build also runs this)."""
import json, os, re, shutil
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(H)
src = os.path.join(H, "tokens.css")
for dst in [os.path.join(R, "website-src", "assets", "tokens.css")]:
    shutil.copyfile(src, dst)
toks = dict(re.findall(r"--ariya-([\w-]+):\s*([^;]+);", open(src).read()))
json.dump(toks, open(os.path.join(H, "tokens.json"), "w"), indent=2)
