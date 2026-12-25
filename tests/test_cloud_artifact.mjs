/* Build the shipped template and exercise the actual generated Worker, not just source. */
import assert from "node:assert/strict";
import { mkdtemp, cp, mkdir, writeFile, readFile, rm, realpath } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const repo=dirname(dirname(fileURLToPath(import.meta.url)));
const temp=await mkdtemp(join(tmpdir(),"knowledge-wallpaper-build-"));
const result=[];
function checked(name,condition){assert.ok(condition,name);result.push(name)}
try {
 const root=join(temp,"template");
 await mkdir(root);
 await cp(join(repo,"web"),join(root,"web"),{recursive:true});
 await cp(join(repo,"cloud"),join(root,"cloud"),{recursive:true});
 // Deliberate synthetic private files: the build must exclude these from the artifact.
 await writeFile(join(root,"web","data","issues","2099-01-01.json"),'{"marker":"NOT_FOR_BUILD"}');
 await writeFile(join(root,"web","assets","private-test.svg"),'<svg><!-- NOT_FOR_BUILD --></svg>');
 await writeFile(join(root,"web","data","index.json"),'["2099-01-01","2000-01-02","2000-01-01"]');
 const out=join(temp,"dist"),python=process.env.PYTHON|| (process.platform==="win32"?"python":"python3");
 const build=spawnSync(python,[join(root,"cloud","build.py"),"--project-id","appgprj_test_build","--out",out],{encoding:"utf8"});
 assert.equal(build.status,0,build.stderr||build.error?.message);
 const manifest=JSON.parse(await readFile(join(out,".openai","hosting.json"),"utf8"));
 checked("Worker manifest",{...manifest}.project_id==="appgprj_test_build"&&manifest.r2==="BUCKET"&&manifest.capabilities.includes("mcp")&&!manifest.static);
 const source=await readFile(join(out,"server","index.js"),"utf8");
 const worker=(await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"))).default;
 checked("Built Worker exports fetch",typeof worker?.fetch==="function");
 function createEnvironment(){
  const map=new Map();
  return {BUCKET:{
   async get(key){
    const entry=map.get(key);if(!entry)return null;
    return {json:async()=>JSON.parse(new TextDecoder().decode(entry.body)),body:entry.body,httpMetadata:entry.metadata?.httpMetadata};
   },
   async put(key,value,metadata){
    map.set(key,{body:typeof value==="string"?new TextEncoder().encode(value):value,metadata});
   },
   async list({prefix,cursor}) {
    const all=[...map.keys()].filter(k=>k.startsWith(prefix)).sort(),start=Number(cursor)||0,end=start+1;
    return {objects:all.slice(start,end).map(key=>({key})),truncated:end<all.length,cursor:String(end)};
   }
  }};
 }
 const first=createEnvironment(),second=createEnvironment(),origin="https://isolated-test.example";
 const call=(env,path,body,extra={})=>worker.fetch(new Request(origin+path,body===undefined?{}:{method:"POST",body:JSON.stringify(body),headers:{"Content-Type":"application/json",...extra}}),env);
 const jsonReq=async(env,path,body,extra)=>{const res=await call(env,path,body,extra);return {status:res.status,data:await res.json()}};
 for(const [path,needle] of [["/","Knowledge Wallpaper"],["/wallpaper.html","content-types.js"],["/settings.html","content-types.js"],["/content-types.js","KnowledgeTypes"],["/app.js","topicGroups"],["/studio.js","contentTypes"],["/style.css","data-layout"]]){
  const r=await call(first,path);checked("Built route "+path,r.status===200&&(await r.text()).includes(needle));
 }
 checked("Bundled index excludes user archive",JSON.stringify((await jsonReq(first,"/data/index.json")).data)==='["2000-01-02","2000-01-01"]');
 checked("User issue excluded", (await call(first,"/data/issues/2099-01-01.json")).status===404);
 checked("User asset excluded", (await call(first,"/assets/private-test.svg")).status===404);
 const defaults=(await jsonReq(first,"/config.json")).data;
 const headers={Origin:origin,"X-Settings-Token":"owner-private-origin"};
 let changed=structuredClone(defaults);changed.name="Artifact QA";changed.topics[0].contentTypes=["news","notes"];changed.topics[0].newsCount=2;changed.topics[0].notesCount=1;
 checked("Cross-origin settings rejected",(await jsonReq(first,"/api/settings",{config:changed},{...headers,Origin:"https://wrong.example"})).status===403);
 const png="iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9ZqC0AAAAASUVORK5CYII=";
 const saved=(await jsonReq(first,"/api/settings",{config:changed,image:"data:image/png;base64,"+png},headers));
 checked("Artifact settings persisted",saved.status===200&&saved.data.saved===true);
 assert.deepEqual((await jsonReq(first,"/config.json")).data,saved.data.config);
 checked("Separate storage retains unmodified config",JSON.stringify((await jsonReq(second,"/config.json")).data)===JSON.stringify(defaults));
 const asset=await call(first,"/"+saved.data.config.artwork.file);
 checked("Uploaded bytes round-trip",asset.status===200&&asset.headers.get("content-type")==="image/png"&&Buffer.from(await asset.arrayBuffer()).equals(Buffer.from(png,"base64")));
 checked("Custom image isolated from second storage",(await call(second,"/"+saved.data.config.artwork.file)).status===404);
 const issue=(date)=>({date,demo:true,sections:{ai:{news:[],notes:[]}}});
 for(const date of ["2026-01-01","2026-01-02","2026-01-03"]){
  checked("Artifact save issue "+date,(await jsonReq(first,"/api/issue",issue(date))).status===200);
  assert.deepEqual((await jsonReq(first,"/data/issues/"+date+".json")).data,issue(date));
 }
 checked("Paginated archive complete",JSON.stringify((await jsonReq(first,"/data/index.json")).data)==='["2026-01-03","2026-01-02","2026-01-01","2000-01-02","2000-01-01"]');
 checked("Dates isolated from second storage",JSON.stringify((await jsonReq(second,"/data/index.json")).data)==='["2000-01-02","2000-01-01"]');
 const bad={...issue("2026-01-03"),sections:{ai:{news:[],notes:[],papers:[]}}};
 checked("Built validator rejects inactive types",(await jsonReq(first,"/api/issue",{issue:bad,replace:true})).status===400);
 const m=(await jsonReq(first,"/mcp",{jsonrpc:"2.0",id:1,method:"tools/call",params:{name:"get_issue",arguments:{date:"2026-01-03"}}})).data;
 checked("Built MCP readback",JSON.stringify(JSON.parse(m.result.content[0].text))===JSON.stringify(issue("2026-01-03")));
 console.log(result.map(x=>"PASS "+x).join("\n"));
 console.log("TOTAL "+result.length+" artifact checks passed");
} finally {
 const target=await realpath(temp), intended=await realpath(tmpdir());
 if(dirname(target)!==intended||!basename(target).startsWith("knowledge-wallpaper-build-"))throw Error("Unexpected temporary test directory");
 await rm(target,{recursive:true,force:true})
}
