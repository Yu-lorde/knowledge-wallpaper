#!/usr/bin/env python3
"""Private loopback wallpaper server with a same-origin settings writer."""
import argparse, base64, binascii, hashlib, hmac, json, re, secrets, webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from update_issue import atomic_json
from identity import installation_id
ROOT=Path(__file__).resolve().parents[1]
MAX_IMAGE=5*1024*1024
MAX_REQUEST=8*1024*1024
HEX=re.compile(r"#[0-9a-fA-F]{6}\Z")
ID=re.compile(r"[-a-z0-9]{1,32}\Z")
def string(value,limit):
    if not isinstance(value,str) or not value.strip() or len(value)>limit: raise ValueError("文字不能为空或超出长度")
    return value.strip()
def integer(value,lo,hi):
    if type(value) is not int or not lo<=value<=hi: raise ValueError(f"数值必须在 {lo}–{hi} 之间")
    return value
def validate_settings(data,root=ROOT):
    c=data.get("config")
    if not isinstance(c,dict): raise ValueError("无效配置")
    out={"name":string(c.get("name"),60),"refreshSeconds":integer(c.get("refreshSeconds"),30,3600)}
    art=c.get("artwork",{});theme=c.get("theme",{})
    if not isinstance(art,dict) or not isinstance(theme,dict): raise ValueError("无效外观配置")
    if art.get("fit") not in ("contain","cover"): raise ValueError("无效图片适配")
    path=art.get("file"); image=data.get("image"); pending=None
    if image is not None:
        if not isinstance(image,str): raise ValueError("无效图片")
        match=re.fullmatch(r"data:image/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)",image)
        if not match: raise ValueError("仅支持 PNG、JPG 或 WebP")
        kind,payload=match.groups()
        try: raw=base64.b64decode(payload,validate=True)
        except binascii.Error as e: raise ValueError("图片编码错误") from e
        if not raw or len(raw)>MAX_IMAGE: raise ValueError("图片不得超过 5 MB")
        sig=(raw.startswith(b"\x89PNG\r\n\x1a\n") if kind=="png" else raw.startswith(b"\xff\xd8\xff") if kind=="jpeg" else raw[:4]==b"RIFF" and raw[8:12]==b"WEBP")
        if not sig: raise ValueError("图片实际格式与扩展名不符")
        path="assets/custom-"+hashlib.sha256(raw).hexdigest()[:16]+("."+("jpg" if kind=="jpeg" else kind))
        pending=(root/"web"/path,raw)
    elif not isinstance(path,str) or not re.fullmatch(r"assets/[a-zA-Z0-9_.-]+",path) or ".." in path or not (root/"web"/path).is_file(): raise ValueError("背景文件不存在或路径不合法")
    out["artwork"]={"file":path,"fit":art["fit"],"widthPercent":integer(art.get("widthPercent"),20,70)}
    if theme.get("font") not in ("serif","sans"): raise ValueError("无效字体")
    out["theme"]={"font":theme["font"]}
    for k in ("paper","news","accent","artBackground"):
        if not isinstance(theme.get(k),str) or not HEX.fullmatch(theme[k]): raise ValueError("颜色必须为六位十六进制")
        out["theme"][k]=theme[k]
    topics=c.get("topics")
    if not isinstance(topics,list) or not 1<=len(topics)<=8: raise ValueError("至少1个、最多8个栏目")
    seen=set();out["topics"]=[]
    for t in topics:
        if not isinstance(t,dict) or not isinstance(t.get("id"),str) or not ID.fullmatch(t["id"]) or t["id"] in seen: raise ValueError("栏目 ID 必须唯一，使用小写字母、数字或连字符")
        seen.add(t["id"]);kind=t.get("kind")
        if kind not in ("research","notes"): raise ValueError("无效栏目类型")
        label=string(t.get("label"),20)
        row={"id":t["id"],"label":label,"title":string(t.get("title") or label+"日报",45),"eyebrow":string(t.get("eyebrow") or "KNOWLEDGE JOURNAL",60),"kind":kind}
        for k in (("papersCount","newsCount") if kind=="research" else ("notesCount",)):row[k]=integer(t.get(k,3),1,20)
        out["topics"].append(row)
    return out,pending

class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control","no-store")
        self.send_header("X-Content-Type-Options","nosniff")
        self.send_header("Referrer-Policy","no-referrer")
        self.send_header("X-Frame-Options","SAMEORIGIN")
        super().end_headers()
    def host_ok(self):
        return self.headers.get("Host")==f"127.0.0.1:{self.server.server_port}" or self.headers.get("Host")==f"localhost:{self.server.server_port}"
    def reply(self,code,payload):
        b=json.dumps(payload,ensure_ascii=False).encode()
        self.send_response(code);self.send_header("Content-Type","application/json; charset=utf-8");self.send_header("Content-Length",str(len(b)));self.end_headers();self.wfile.write(b)
    def do_GET(self):
        if not self.host_ok(): return self.reply(403,{"error":"仅允许本机访问"})
        if urlsplit(self.path).path=="/api/health":
            web=self.server.project_root/"web";ready=False
            try:
                config=json.loads((web/"config.json").read_text(encoding="utf-8"))
                dates=json.loads((web/"data/index.json").read_text(encoding="utf-8"))
                assert isinstance(config.get("topics"),list) and config["topics"]
                assert isinstance(dates,list) and dates and isinstance(dates[0],str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}",dates[0])
                latest=json.loads((web/"data/issues"/(dates[0]+".json")).read_text(encoding="utf-8"))
                assert latest.get("date")==dates[0] and isinstance(latest.get("sections"),dict)
                ready=all((web/name).is_file() and (web/name).stat().st_size>0 for name in ("wallpaper.html","app.js","style.css"))
            except (OSError,ValueError,AssertionError,AttributeError,TypeError):pass
            return self.reply(200,{"app":"knowledge-wallpaper","installation":self.server.installation,"ready":ready})
        if urlsplit(self.path).path=="/api/settings-token": return self.reply(200,{"token":self.server.settings_token})
        return super().do_GET()
    def do_HEAD(self):
        if not self.host_ok(): return self.reply(403,{"error":"仅允许本机访问"})
        return super().do_HEAD()
    def do_POST(self):
        if urlsplit(self.path).path!="/api/settings":return self.reply(404,{"error":"Not found"})
        origin="http://"+str(self.headers.get("Host",""))
        if not self.host_ok() or self.headers.get("Origin")!=origin or not hmac.compare_digest(self.headers.get("X-Settings-Token",""),self.server.settings_token):return self.reply(403,{"error":"仅允许本机同源设置页面保存"})
        if self.headers.get("Content-Type","").split(";")[0]!="application/json":return self.reply(415,{"error":"仅接受JSON"})
        try:
            n=int(self.headers.get("Content-Length","0"))
            if not 1<=n<=MAX_REQUEST:return self.reply(413,{"error":"请求过大"})
            payload=json.loads(self.rfile.read(n))
            if not isinstance(payload,dict):raise ValueError("无效数据")
            config,pending=validate_settings(payload,self.server.project_root)
            if pending:
                p,raw=pending
                if not p.exists():p.write_bytes(raw)
            atomic_json(self.server.project_root/"web/config.json",config)
            return self.reply(200,{"saved":True,"config":config})
        except (ValueError,TypeError,json.JSONDecodeError):return self.reply(400,{"error":"配置无效，请检查栏目 ID、颜色、比例和图片格式。"})
        except OSError:return self.reply(500,{"error":"本地写入失败，请检查目录权限。"})
def build_server(root,port):
    handler=partial(Handler,directory=str(root/"web"))
    server=ThreadingHTTPServer(("127.0.0.1",port),handler)
    server.settings_token=secrets.token_urlsafe(32);server.project_root=root;server.installation=installation_id(root)
    return server
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--port",type=int,default=8765);p.add_argument("--open",action="store_true")
    a=p.parse_args()
    if not 1024<=a.port<=65535:p.error("port must be 1024–65535")
    with build_server(ROOT,a.port) as server:
        base=f"http://127.0.0.1:{a.port}"
        print("Studio: "+base+"/settings.html\nWallpaper: "+base+"/wallpaper.html",flush=True)
        if a.open:webbrowser.open(base+"/settings.html")
        print("Keep this terminal running; Ctrl+C stops it.",flush=True)
        try:server.serve_forever()
        except KeyboardInterrupt:pass
if __name__=="__main__":main()
