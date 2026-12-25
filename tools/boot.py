#!/usr/bin/env python3
"""Start the local journal quietly, then ask Lively to reload its existing wallpapers."""
import argparse, json, logging, os, shutil, subprocess, sys, time, urllib.error, urllib.request
from pathlib import Path
from identity import installation_id
ROOT=Path(__file__).resolve().parents[1]
PORT=8765
class RejectRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*args,**kwargs):return None
def probe(root,port=PORT,timeout=1.0):
 """ready is this installation only; unknown responders are conflicts, never killed."""
 url=f"http://127.0.0.1:{port}/api/health"
 opener=urllib.request.build_opener(urllib.request.ProxyHandler({}),RejectRedirect())
 try:
  with opener.open(url,timeout=timeout) as r:
   try:d=json.loads(r.read(4096))
   except (ValueError,UnicodeError):return "foreign"
   if not isinstance(d,dict) or d.get("app")!="knowledge-wallpaper" or d.get("installation")!=installation_id(root):return "foreign"
   return "ready" if d.get("ready") is True else "unhealthy"
 except urllib.error.HTTPError:return "foreign"
 except (urllib.error.URLError, TimeoutError, OSError):return "unavailable"
def wait_ready(root,port=PORT,seconds=35,probe_fn=probe,sleep_fn=time.sleep):
 end=time.monotonic()+seconds
 while True:
  state=probe_fn(root,port)
  if state in ("ready","foreign"):return state
  if time.monotonic()>=end:return "unavailable"
  sleep_fn(min(.7,max(0,end-time.monotonic())))
def resolve_lively(explicit=None):
 """Use a user-selected executable, PATH, or standard installer locations only."""
 if explicit:
  p=Path(explicit)
  return str(p.resolve()) if p.is_file() and p.name.lower() in ("lively.exe","livelycu.exe") else None
 for name in ("Livelycu.exe","Lively.exe"):
  p=shutil.which(name)
  if p:return p
 for base in (os.environ.get("ProgramFiles"),os.environ.get("ProgramFiles(x86)"),os.environ.get("LOCALAPPDATA")):
  if base:
   for folder in ("Lively Wallpaper","Programs/Lively Wallpaper"):
    p=Path(base)/folder/"Lively.exe"
    if p.is_file():return str(p)
 return None
def hidden_options():
 return {"creationflags":subprocess.CREATE_NO_WINDOW} if os.name=="nt" else {}
def spawn_server(root,port,logpath):
 # Start only our server; don't kill a process when a port is busy.
 exe=Path(sys.executable)
 if exe.name.lower()=="pythonw.exe" and exe.with_name("python.exe").is_file():exe=exe.with_name("python.exe")
 with open(logpath,"a",encoding="utf-8") as log:
  return subprocess.Popen([str(exe),str(root/"tools/serve.py"),"--port",str(port)],cwd=str(root),stdout=log,stderr=subprocess.STDOUT,stdin=subprocess.DEVNULL,**hidden_options())
def reload_lively(exe,logger,runner=subprocess.Popen,sleep_fn=time.sleep,attempts=3):
 """Official CLI reloads already-applied wallpapers; no imports or app settings changed."""
 if not exe:
  logger.warning("Lively CLI not found. Enable Lively startup separately and re-select wallpaper if needed.");return "missing"
 for attempt in range(attempts):
  try:
   child=runner([exe,"setwp","--file","reload"],stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,**hidden_options())
   try:code=child.wait(timeout=8)
   except subprocess.TimeoutExpired:
    logger.warning("Lively request is still running; no duplicate restart attempted.");return "pending"
   if code==0:
    logger.info("Lively reload command returned 0; desktop rendering not independently verified.");return "requested"
   logger.warning("Lively reload exit code %s (attempt %s)",code,attempt+1)
  except OSError as e:logger.warning("Could not start Lively CLI: %s",type(e).__name__)
  if attempt+1<attempts:sleep_fn(3)
 return "failed"
def start(root,port,logger,lively_exe=None,do_reload=True,probe_fn=probe,wait_fn=wait_ready,spawn_fn=spawn_server,reload_fn=reload_lively):
 state=probe_fn(root,port)
 if state=="foreign":
  logger.error("Port %s is in use by another service; nothing was stopped",port);return False
 if state=="unavailable":
  try:spawn_fn(root,port,root/".runtime/server.log")
  except OSError as e:logger.error("Local service failed to start: %s",type(e).__name__);return False
 if state!="ready":state=wait_fn(root,port)
 if state!="ready":
  logger.error("Local service health check failed (%s); skipped Lively reload",state);return False
 logger.info("Local service ready on port %s",port)
 if do_reload:reload_fn(resolve_lively(lively_exe),logger)
 return True
def main():
 p=argparse.ArgumentParser(description=__doc__);p.add_argument("--lively-exe");p.add_argument("--no-reload",action="store_true");args=p.parse_args()
 logdir=ROOT/".runtime";logdir.mkdir(exist_ok=True)
 logging.basicConfig(filename=logdir/"boot.log",level=logging.INFO,format="%(asctime)s %(levelname)s %(message)s",encoding="utf-8")
 logger=logging.getLogger("knowledge-wallpaper")
 if os.name!="nt":logger.error("Windows startup is not supported on this OS");return 2
 return 0 if start(ROOT,PORT,logger,args.lively_exe,not args.no_reload) else 1
if __name__=="__main__":raise SystemExit(main())
