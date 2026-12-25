#!/usr/bin/env python3
"""Explicit opt-in user-level startup registration. No administrator rights or forced Lively settings."""
import argparse,os,shutil,subprocess,sys
from pathlib import Path
from identity import installation_id
from boot import resolve_lively
ROOT=Path(__file__).resolve().parents[1]
RUN_KEY=r"Software\Microsoft\Windows\CurrentVersion\Run"
NAME="KnowledgeWallpaper-"+installation_id(ROOT)
def pythonw_command():
 exe=Path(sys.executable)
 if exe.name.lower()=="pythonw.exe" and exe.is_file():return [str(exe)]
 sibling=exe.with_name("pythonw.exe")
 if sibling.is_file():return [str(sibling)]
 launcher=shutil.which("pyw.exe")
 if launcher:return [launcher,"-3"]
 raise RuntimeError("No windowless Python launcher found. Install regular Python 3 from python.org.")
def make_command(root,pythonw,lively=None,no_reload=False):
 args=[*pythonw,str(root/"tools/boot.py")]
 if lively:args+=["--lively-exe",str(lively)]
 if no_reload:args+=["--no-reload"]
 command=subprocess.list2cmdline(args)
 if len(command)>260:raise RuntimeError("Windows Run entry exceeds 260 characters; move template to a shorter folder.")
 return command,args
def main():
 p=argparse.ArgumentParser();p.add_argument("action",choices=("enable","disable","status"));p.add_argument("--lively-exe");p.add_argument("--no-reload",action="store_true");args=p.parse_args()
 if os.name!="nt":p.exit(2,"Windows-only. No startup settings changed.\n")
 import winreg
 try:
  with winreg.CreateKeyEx(winreg.HKEY_CURRENT_USER,RUN_KEY,0,winreg.KEY_QUERY_VALUE|winreg.KEY_SET_VALUE) as key:
   try:previous=winreg.QueryValueEx(key,NAME)[0]
   except FileNotFoundError:previous=None
   if args.action=="status":
    print("Startup enabled." if previous else "Startup disabled.")
    print("Logs:",ROOT/".runtime/boot.log");return 0
   if args.action=="disable":
    if previous is not None:winreg.DeleteValue(key,NAME)
    print("Removed this template's startup entry. Existing wallpaper/server not stopped.");return 0
   if args.lively_exe and not resolve_lively(args.lively_exe):raise RuntimeError("Choose the official Lively.exe or Livelycu.exe file.")
   pythonw=pythonw_command();lively=resolve_lively(args.lively_exe) if not args.no_reload else None
   command,argv=make_command(ROOT,pythonw,lively,args.no_reload)
   if previous and str(ROOT/"tools/boot.py").lower() not in previous.lower():raise RuntimeError("Unexpected existing registration; will not overwrite.")
   print("This registers only the Knowledge Wallpaper local-server startup for your current Windows user.")
   print("It will not change existing wallpapers, Lively startup switches, or other apps.")
   if not args.no_reload:print("After the server is healthy, it will request a reload of already-applied Lively wallpapers.")
   if input("Enable at sign-in? [y/N] ").strip().lower() not in ("y","yes"):print("Cancelled.");return 0
   (ROOT/".runtime").mkdir(exist_ok=True)
   winreg.SetValueEx(key,NAME,0,winreg.REG_SZ,command)
   if winreg.QueryValueEx(key,NAME)[0]!=command:raise RuntimeError("Startup registration readback failed")
   print("Startup enabled; logs:",ROOT/".runtime/boot.log")
   if not lively and not args.no_reload:print("Lively CLI not detected. Keep Lively's own startup enabled; manual reload may be necessary.")
   subprocess.Popen(argv,cwd=str(ROOT),stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,creationflags=subprocess.CREATE_NO_WINDOW)
   print("Background startup requested. Verify wallpaper visibility in Lively.");return 0
 except (OSError,RuntimeError) as e:p.exit(1,str(e)+"\n")
if __name__=="__main__":raise SystemExit(main())
