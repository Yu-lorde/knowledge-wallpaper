#!/usr/bin/env python3
"""Opt-in live acceptance checks. Writes synthetic data to a NEW owner-private Sites test deployment only."""
import urllib.request, urllib.error, urllib.parse, argparse, getpass, itertools, base64, copy, json
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*a,**k):return None
class Result:
    def __init__(self,r):self.status_code=r.code;self.headers=r.headers;self.content=r.read()
    def json(self):return json.loads(self.content)
opener=urllib.request.build_opener(NoRedirect())
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument("--site-url",required=True,help="HTTPS origin of a fresh owner-private ChatGPT Sites test deployment")
parser.add_argument("--confirm-fresh-owner-private-site",action="store_true",help="Explicitly permit synthetic writes to a newly created test Site; never use on a populated site")
args=parser.parse_args()
u=urllib.parse.urlsplit(args.site_url)
if not args.confirm_fresh_owner_private_site or u.scheme!="https" or not u.hostname or not u.hostname.endswith(".chatgpt.site") or u.username or u.password or u.port or u.path not in ("","/") or u.query or u.fragment:
    parser.error("Supply only the HTTPS origin of a NEW private test Site and explicit confirmation.")
BASE="https://"+u.netloc
token=getpass.getpass("Authorized Sites service credential (input hidden): ")
if not token:parser.error("The service credential is required.")
passed=[]
def check(name,condition):
    if not condition: raise AssertionError(name)
    passed.append(name); print("PASS",name,flush=True)
def req(path,method="GET",body=None,auth=True,extra=None):
    headers={"OAI-Sites-Authorization":"Bearer "+token} if auth else {}
    if extra:headers.update(extra)
    if body is not None:headers["Content-Type"]="application/json"
    request=urllib.request.Request(BASE+path,data=json.dumps(body).encode() if body is not None else None,headers=headers,method=method)
    try:
        with opener.open(request,timeout=30) as r:return Result(r)
    except urllib.error.HTTPError as r:return Result(r)
def js(path,method="GET",body=None,extra=None,expected=200):
    r=req(path,method,body,extra=extra);assert r.status_code==expected,(path,r.status_code,r.headers.get("content-type"));return r.json()
for path in ["/config.json","/settings.html","/data/index.json"]:
    r=req(path,auth=False)
    check("anonymous access blocked "+path,r.status_code in (301,302,303,307,308,401,403))
for path,needle in [("/",b"Knowledge Wallpaper"),("/wallpaper.html",b"content-types.js"),("/settings.html",b"content-types.js"),("/content-types.js",b"KnowledgeTypes"),("/studio.js",b"contentTypes"),("/app.js",b"topicGroups"),("/style.css",b"data-layout")]:
    r=req(path); check("deployed resource "+path,r.status_code==200 and needle in r.content)
defaults=js("/config.json");check("clean default config",defaults["artwork"]["file"]=="assets/wallpaper.svg" and defaults["name"]=="我的知识壁纸" and [t["id"] for t in defaults["topics"]]==["ai","technology","learning"])
old_dates=js("/data/index.json");check("only bundled demo dates",old_dates==["2000-01-02","2000-01-01"])
old_demo=js("/data/issues/2000-01-02.json");check("bundled demo readable",old_demo.get("demo") is True)
# Only after confirming a fresh, unpopulated test deployment, probe unauthorized writes.
r=req("/api/issue","POST",{"date":"2099-01-01","sections":{}},auth=False)
check("anonymous write blocked",r.status_code in (301,302,303,307,308,401,403))
setting_token=js("/api/settings-token")["token"]
headers={"Origin":BASE,"X-Settings-Token":setting_token}
check("cross-origin settings write denied",req("/api/settings","POST",{"config":defaults},extra={**headers,"Origin":"https://example.org"}).status_code==403)
check("invalid settings token denied",req("/api/settings","POST",{"config":defaults},extra={**headers,"X-Settings-Token":"invalid"}).status_code==403)
keys=("papers","news","notes")
combos=[c for n in range(1,4) for c in itertools.combinations(keys,n)]
cfg=copy.deepcopy(defaults);cfg["name"]="云端验收 · 演示数据";cfg["topics"]=[]
for i,groups in enumerate(combos,1):
    t={"id":f"qa-{i}","label":f"验收栏目 {i}","title":f"QA {i}","eyebrow":"QA TEST","contentTypes":list(groups)}
    for g in groups:t[g+"Count"]=keys.index(g)+1
    cfg["topics"].append(t)
cfg["artwork"]["widthPercent"]=43
cfg["theme"]["paper"]="#536B89"
img=base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9ZqC0AAAAASUVORK5CYII=")
bad=copy.deepcopy(cfg);bad["topics"][0]["contentTypes"]=[]
check("empty selection rejected",req("/api/settings","POST",{"config":bad},extra=headers).status_code==400)
check("invalid PNG rejected",req("/api/settings","POST",{"config":cfg,"image":"data:image/png;base64,YWJj"},extra=headers).status_code==400)
result=js("/api/settings","POST",{"config":cfg,"image":"data:image/png;base64,"+base64.b64encode(img).decode()},headers)
check("actual R2 settings save acknowledged",result["saved"] is True)
actual=js("/config.json")
check("saved settings read back exactly",actual==result["config"])
check("all 7 content combinations survived cloud storage",all(t["contentTypes"]==list(c) for t,c in zip(actual["topics"],combos)))
check("all selected counts retained and unused counts absent",all(all((g+"Count" in t)==(g in c) and (g not in c or t[g+"Count"]==keys.index(g)+1) for g in keys) for t,c in zip(actual["topics"],combos)))
r=req("/"+actual["artwork"]["file"]);check("uploaded R2 image publicly inaccessible without auth and owner readback byte-exact",r.status_code==200 and r.content==img and r.headers["content-type"].startswith("image/png") and req("/"+actual["artwork"]["file"],auth=False).status_code in (301,302,303,307,308,401,403))
def article(group,i):return {"title":f"QA 测试样例 {group} {i}","summary":"合成验收数据，非实际论文或新闻。","link":"https://example.org/"}
issue={"date":"2099-01-01","demo":True,"sections":{t["id"]:{g:[article(g,i) for i in range(1,t[g+"Count"]+1)] for g in t["contentTypes"]} for t in actual["topics"]}}
sav=js("/api/issue","POST",issue)
check("authorized daily issue write",sav["saved"] is True)
check("R2 issue readback exactly equals input",js("/data/issues/2099-01-01.json")==issue)
check("date index contains new issue and both demo dates",js("/data/index.json")==["2099-01-01",*old_dates])
check("old archive intact",js("/data/issues/2000-01-02.json")==old_demo)
check("idempotent identical re-write",js("/api/issue","POST",issue)["saved"] is True)
diff=copy.deepcopy(issue);diff["sections"]["qa-1"]["papers"][0]["title"]="QA corrected"
check("different existing date rejected without replace",req("/api/issue","POST",diff).status_code==400)
check("explicit correction succeeds",js("/api/issue","POST",{"issue":diff,"replace":True})["saved"] is True and js("/data/issues/2099-01-01.json")==diff)
bad=copy.deepcopy(diff);bad["sections"]["qa-1"]["news"]=[]
check("unselected group rejected",req("/api/issue","POST",{"issue":bad,"replace":True}).status_code==400)
bad=copy.deepcopy(diff);del bad["sections"]["qa-1"]["papers"]
check("missing selected group rejected",req("/api/issue","POST",{"issue":bad,"replace":True}).status_code==400)
bad=copy.deepcopy(diff);bad["sections"]["qa-1"]["papers"][0]["link"]="javascript:alert(1)"
check("unsafe link rejected",req("/api/issue","POST",{"issue":bad,"replace":True}).status_code==400)
bad=copy.deepcopy(diff);bad["date"]="2026-02-31"
check("invalid date rejected",req("/api/issue","POST",bad).status_code==400)
restored=js("/api/settings","POST",{"config":defaults},headers)
check("restore initial test appearance and topics",restored["saved"] is True and js("/config.json")==restored["config"])
print("TOTAL",len(passed),"HTTP checks passed",flush=True)
print("MCP uses separate OAuth authorization on Sites. Test get_config, save_issue, get_issue and list_issue_dates via your own Site's connected tools; do not reuse the HTTP service token on /mcp.",flush=True)
