import base64,copy,http.client,json,sys,threading,unittest,tempfile,shutil
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/"tools"))
from serve import build_server,validate_settings
class Studio(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.root=Path(self.tmp.name);shutil.copytree(ROOT/"web",self.root/"web")
  self.server=build_server(self.root,0);self.thread=threading.Thread(target=self.server.serve_forever,daemon=True);self.thread.start()
  self.host=f"127.0.0.1:{self.server.server_port}";self.config=json.loads((self.root/"web/config.json").read_text());self.config["name"]="新知识壁纸"
 def tearDown(self):self.server.shutdown();self.server.server_close();self.thread.join();self.tmp.cleanup()
 def request(self,method,path,data=None,origin=None,token=None,host=None):
  conn=http.client.HTTPConnection("127.0.0.1",self.server.server_port,timeout=5)
  h={"Host":host or self.host}
  if method=="POST":h.update({"Content-Type":"application/json","Origin":origin or "http://"+self.host,"X-Settings-Token":token or self.server.settings_token})
  conn.request(method,path,body=json.dumps(data).encode() if data is not None else None,headers=h);r=conn.getresponse();res=(r.status,json.loads(r.read()));conn.close();return res
 def test_save_and_read(self):
  c=self.config;c["artwork"]["widthPercent"]=37;c["theme"]["paper"]="#567890";c["topics"].append({"id":"new-topic","label":"新栏目","kind":"notes","notesCount":4});s,d=self.request("POST","/api/settings",{"config":c});self.assertEqual(s,200);self.assertTrue(d["saved"]);s,r=self.request("GET","/config.json");self.assertEqual(r["artwork"]["widthPercent"],37);self.assertEqual(r["topics"][-1]["notesCount"],4)
 def test_reject_cross_origin_and_token(self):
  self.assertEqual(self.request("POST","/api/settings",{"config":self.config},origin="https://attacker.example")[0],403);self.assertEqual(self.request("POST","/api/settings",{"config":self.config},token="bad")[0],403)
 def test_reject_untrusted_host(self):
  self.assertEqual(self.request("GET","/api/settings-token",host="example.com")[0],403)
 def test_reject_unsafe_image(self):
  self.assertEqual(self.request("POST","/api/settings",{"config":self.config,"image":"data:image/png;base64,"+base64.b64encode(b"<script>bad</script>").decode()})[0],400)
 def test_upload_png(self):
  raw=base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9ZqC0AAAAASUVORK5CYII=")
  s,d=self.request("POST","/api/settings",{"config":self.config,"image":"data:image/png;base64,"+base64.b64encode(raw).decode()});self.assertEqual(s,200);file=self.root/"web"/d["config"]["artwork"]["file"];self.assertEqual(file.read_bytes(),raw)
 def test_duplicate_topic(self):
  self.config["topics"].append(copy.deepcopy(self.config["topics"][0]));self.assertEqual(self.request("POST","/api/settings",{"config":self.config})[0],400)
if __name__=="__main__":unittest.main()
