#!/usr/bin/env python3
"""Validate and install one daily issue, without exposing a write endpoint."""
import argparse, datetime as dt, json, os, re, tempfile
from pathlib import Path
from urllib.parse import urlsplit

ROOT=Path(__file__).resolve().parents[1]
ID=re.compile(r"[-a-z0-9]{1,32}\Z")
DATE=re.compile(r"\d{4}-\d{2}-\d{2}\Z")
def read(path):
    with open(path,encoding="utf-8-sig") as f: return json.load(f)
def check_date(value):
    if not isinstance(value,str) or not DATE.fullmatch(value): raise ValueError("date must be YYYY-MM-DD")
    dt.date.fromisoformat(value)
def https(value):
    if not isinstance(value,str): return False
    u=urlsplit(value)
    return u.scheme=="https" and bool(u.hostname) and not u.username and not u.password
GROUPS=("papers","news","notes")
def selected_groups(topic):
    if "contentTypes" in topic:
        values=topic["contentTypes"]
    else:
        values={"research":["papers","news"],"notes":["notes"]}.get(topic.get("kind")) if isinstance(topic.get("kind"),str) else None
    if not isinstance(values,list) or not 1<=len(values)<=len(GROUPS) or any(not isinstance(g,str) or g not in GROUPS for g in values) or len(set(values))!=len(values):
        raise ValueError("Select at least one unique content type: papers, news, notes")
    return tuple(g for g in GROUPS if g in values)
def validate(config,issue):
    if not isinstance(config,dict) or not isinstance(config.get("topics"),list): raise ValueError("config.topics must be a list")
    topics=config["topics"]
    if not 1<=len(topics)<=8: raise ValueError("Use 1–8 topics")
    spec={}
    for t in topics:
        if not isinstance(t,dict) or not isinstance(t.get("id"),str) or not ID.fullmatch(t["id"]) or t["id"] in spec: raise ValueError("Invalid or duplicate topic id")
        if not isinstance(t.get("label"),str) or not t["label"].strip(): raise ValueError("Invalid label")
        spec[t["id"]]=selected_groups(t)
    if not isinstance(issue,dict): raise ValueError("Issue must be an object")
    check_date(issue.get("date"))
    if not isinstance(issue.get("sections"),dict): raise ValueError("sections must be an object")
    for key,section in issue["sections"].items():
        if key not in spec: raise ValueError("Unknown topic: "+key)
        if not isinstance(section,dict): raise ValueError("Section must be an object: "+key)
        expected=spec[key]
        if any(k not in expected+("recommendation",) for k in section): raise ValueError("Unexpected field in "+key)
        if "recommendation" in section and not isinstance(section["recommendation"],str): raise ValueError("Invalid recommendation")
        for group in expected:
            rows=section.get(group)
            if not isinstance(rows,list) or len(rows)>20: raise ValueError(f"{key}.{group} must be a list with 0–20 entries")
            for item in rows:
                if not isinstance(item,dict) or not all(isinstance(item.get(field),str) and item[field].strip() for field in ("title","summary","link")) or not https(item["link"]): raise ValueError(f"{key}.{group}: title, summary and safe HTTPS link required")
                for opt in ("subtitle","source","method","result","date","project"):
                    if opt in item and not isinstance(item[opt],str): raise ValueError("Invalid "+opt)
                if item.get("date"): check_date(item["date"])
                if item.get("project") and not https(item["project"]): raise ValueError("Invalid project URL")
                if "highlights" in item and (not isinstance(item["highlights"],list) or not all(isinstance(x,str) and len(x)<=60 for x in item["highlights"])): raise ValueError("Invalid highlights")
    if len(json.dumps(issue,ensure_ascii=False).encode("utf-8"))>250_000: raise ValueError("Issue exceeds 250 KB")
    return issue

def atomic_json(path,value):
    path.parent.mkdir(parents=True,exist_ok=True)
    fd,tmp=tempfile.mkstemp(dir=path.parent,prefix=".issue-",suffix=".tmp")
    try:
        with os.fdopen(fd,"w",encoding="utf-8",newline="\n") as f:
            json.dump(value,f,ensure_ascii=False,indent=2);f.write("\n");f.flush();os.fsync(f.fileno())
        os.replace(tmp,path)
    finally:
        if os.path.exists(tmp): os.unlink(tmp)

def install(root,issue,replace=False):
    cfg=read(root/"web/config.json"); validate(cfg,issue)
    folder=root/"web/data/issues"; target=folder/(issue["date"]+".json")
    if target.exists() and read(target)!=issue and not replace: raise ValueError("Date already exists; pass --replace only for an intentional update")
    if not target.exists() or read(target)!=issue: atomic_json(target,issue)
    dates=[]
    for p in folder.glob("*.json"):
        try: check_date(p.stem)
        except ValueError: continue
        dates.append(p.stem)
    index=sorted(set(dates),reverse=True)
    atomic_json(root/"web/data/index.json",index)
    if read(target)!=issue or issue["date"] not in read(root/"web/data/index.json"): raise RuntimeError("Readback failed")
    return target

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("issue",type=Path); parser.add_argument("--root",type=Path,default=ROOT); parser.add_argument("--replace",action="store_true")
    args=parser.parse_args()
    try: target=install(args.root,read(args.issue),args.replace)
    except (OSError,ValueError,RuntimeError) as exc: parser.exit(2,"Error: "+str(exc)+"\n")
    print("Saved and verified: "+str(target))
if __name__=="__main__": main()
