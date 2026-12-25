import logging,shutil,subprocess,sys,tempfile,threading,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/"tools"))
import boot,autostart
from serve import build_server
class BootTest(unittest.TestCase):
 def setUp(self):
  self.temp=tempfile.TemporaryDirectory();self.root=Path(self.temp.name);(self.root/".runtime").mkdir()
  self.trace=[];self.log=logging.getLogger("test")
 def tearDown(self):self.temp.cleanup()
 def run_state(self,state,after="ready",do_reload=True):
  def spawn(*a):self.trace.append("start-server")
  def wait(*a):self.trace.append("health-ready" if after=="ready" else "health-failed");return after
  def reload(*a):self.trace.append("reload-lively")
  return boot.start(self.root,8765,self.log,do_reload=do_reload,probe_fn=lambda *a:state,wait_fn=wait,spawn_fn=spawn,reload_fn=reload)
 def test_start_order(self):
  self.assertTrue(self.run_state("unavailable"));self.assertEqual(self.trace,["start-server","health-ready","reload-lively"])
 def test_already_ready(self):
  self.assertTrue(self.run_state("ready"));self.assertEqual(self.trace,["reload-lively"])
 def test_foreign_port(self):
  self.assertFalse(self.run_state("foreign"));self.assertEqual(self.trace,[])
 def test_unhealthy_existing_no_duplicate(self):
  self.assertFalse(self.run_state("unhealthy","unavailable"));self.assertEqual(self.trace,["health-failed"])
 def test_timeout_skips_reload(self):
  self.assertFalse(self.run_state("unavailable","unavailable"));self.assertEqual(self.trace,["start-server","health-failed"])
 def test_no_reload_option(self):
  self.assertTrue(self.run_state("unavailable",do_reload=False));self.assertEqual(self.trace,["start-server","health-ready"])
 def test_missing_lively(self):self.assertEqual(boot.reload_lively(None,self.log),"missing")
 def test_bounded_retry(self):
  def run(*a,**kw):
   self.trace.append(a[0])
   class P:
    def wait(self,timeout):return 1
   return P()
  self.assertEqual(boot.reload_lively("Lively.exe",self.log,runner=run,sleep_fn=lambda x:None),"failed");self.assertEqual(len(self.trace),3);self.assertEqual(self.trace[0],["Lively.exe","setwp","--file","reload"])
 def test_pending_no_duplicate(self):
  def run(*a,**kw):
   self.trace.append(1)
   class P:
    def wait(self,timeout):raise subprocess.TimeoutExpired(a[0],timeout)
   return P()
  self.assertEqual(boot.reload_lively("Lively.exe",self.log,runner=run,sleep_fn=lambda x:None),"pending");self.assertEqual(len(self.trace),1)
 def test_quote_paths(self):
  cmd,args=autostart.make_command(Path("C:/Users/Test Person/Wall"),["C:/Program Files/Python/pythonw.exe"],"C:/Program Files/Lively Wallpaper/Lively.exe")
  self.assertIn('"C:/Program Files/Python/pythonw.exe"',cmd);self.assertIn("--lively-exe",args);self.assertIn("boot.py",cmd)
 def test_real_health_and_foreign_installation(self):
  shutil.copytree(ROOT/"web",self.root/"web")
  server=build_server(self.root,0);thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
  try:
   port=server.server_port
   self.assertEqual(boot.probe(self.root,port),"ready")
   self.assertEqual(boot.probe(self.root/"different",port),"foreign")
   (self.root/"web/config.json").write_text("not json")
   self.assertEqual(boot.probe(self.root,port),"unhealthy")
  finally:server.shutdown();server.server_close();thread.join()
if __name__=="__main__":unittest.main()
