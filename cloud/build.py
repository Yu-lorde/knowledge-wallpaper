#!/usr/bin/env python3
"""Package the generic website as a Sites Worker after owner creates a private Site."""
import argparse,base64,json,mimetypes,re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser(description=__doc__);p.add_argument("--project-id",required=True);p.add_argument("--out",type=Path,default=ROOT/"dist");a=p.parse_args()
if not re.fullmatch(r"appgprj_[A-Za-z0-9_-]+",a.project_id):p.error("Use the actual new Sites project ID")
paths=["index.html","wallpaper.html","style.css","content-types.js","app.js","settings.html","studio.css","studio.js","config.json","assets/wallpaper.svg","data/index.json","data/issues/2000-01-01.json","data/issues/2000-01-02.json"]
# Only allowlisted defaults. Do not accidentally publish populated archives or custom images.
config=json.loads((ROOT/"web/config.json").read_text(encoding="utf-8"));assert config["artwork"]["file"]=="assets/wallpaper.svg","Deploy clean template; customize pictures in the private studio afterward"
files={}
for name in paths:
 f=ROOT/"web"/name;mime=mimetypes.guess_type(name)[0] or "application/octet-stream"
 if mime.startswith("text/") or mime in ("application/javascript","application/json"):mime+="; charset=utf-8"
 raw=b'["2000-01-02","2000-01-01"]' if name=="data/index.json" else f.read_bytes()
 files["/"+name]={"mime":mime,"data":base64.b64encode(raw).decode()}
# Build one self-contained Worker module.
server=a.out/"server";server.mkdir(parents=True,exist_ok=True)
worker=(ROOT/"cloud/worker.mjs").read_text(encoding="utf-8")+"\nconst files="+json.dumps(files,separators=(",",":"))+";\nexport default makeWorker(files);\n"
(server/"index.js").write_text(worker,encoding="utf-8")
manifest={"project_id":a.project_id,"r2":"BUCKET","capabilities":["mcp"]}
(a.out/".openai").mkdir(exist_ok=True);(a.out/".openai/hosting.json").write_text(json.dumps(manifest,indent=2),encoding="utf-8")
print("Worker artifact ready:",a.out)
