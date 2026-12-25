import copy, importlib.util, itertools, json, shutil, tempfile, unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location("update_issue",ROOT/"tools/update_issue.py")
mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
class TestIssue(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.root=Path(self.tmp.name)
        shutil.copytree(ROOT/"web",self.root/"web")
        self.issue=mod.read(self.root/"web/data/issues/2000-01-02.json")
        self.issue["date"]="2026-01-02"
        self.issue["demo"]=False
    def tearDown(self): self.tmp.cleanup()
    def test_install_and_preserve_archive(self):
        p=mod.install(self.root,self.issue)
        self.assertEqual(mod.read(p),self.issue)
        self.assertEqual(mod.read(self.root/"web/data/index.json"),["2026-01-02","2000-01-02","2000-01-01"])
        self.assertEqual(mod.install(self.root,self.issue),p)
    def test_replace_explicit(self):
        p=mod.install(self.root,self.issue)
        new=copy.deepcopy(self.issue);new["sections"]["learning"]["notes"][0]["title"]="Correction"
        with self.assertRaises(ValueError):mod.install(self.root,new)
        self.assertEqual(mod.read(p),self.issue)
        mod.install(self.root,new,True)
        self.assertEqual(mod.read(p),new)
    def test_invalid_link(self):
        self.issue["sections"]["ai"]["papers"][0]["link"]="javascript:alert(1)"
        with self.assertRaises(ValueError):mod.install(self.root,self.issue)
    def test_invalid_date(self):
        self.issue["date"]="2026-02-31"
        with self.assertRaises(ValueError):mod.install(self.root,self.issue)
    def test_unknown_topic(self):
        self.issue["sections"]["unknown"]={"notes":[]}
        with self.assertRaises(ValueError):mod.install(self.root,self.issue)
    def test_content_combinations_validate_exact_arrays(self):
        cfg=mod.read(self.root/"web/config.json")
        keys=("papers","news","notes")
        for n in (1,2,3):
            for groups in itertools.combinations(keys,n):
                with self.subTest(groups=groups):
                    cfg["topics"][0]["contentTypes"]=list(groups)
                    section={g:[] for g in groups}
                    issue={"date":"2026-01-03","sections":{"ai":section}}
                    self.assertEqual(mod.validate(cfg,issue),issue)
                    missing=copy.deepcopy(issue);del missing["sections"]["ai"][groups[0]]
                    with self.assertRaises(ValueError):mod.validate(cfg,missing)
                    for g in set(keys)-set(groups):
                        extra=copy.deepcopy(issue);extra["sections"]["ai"][g]=[]
                        with self.assertRaises(ValueError):mod.validate(cfg,extra)
    def test_legacy_issue_config_supported(self):
        cfg=mod.read(self.root/"web/config.json")
        for t in cfg["topics"]:
            types=t.pop("contentTypes")
            t["kind"]="notes" if types==["notes"] else "research"
        self.assertEqual(mod.validate(cfg,self.issue),self.issue)
    def test_private_link_auth(self):
        self.issue["sections"]["ai"]["papers"][0]["link"]="https://user:password@example.com/"
        with self.assertRaises(ValueError):mod.install(self.root,self.issue)
if __name__=="__main__":unittest.main()
