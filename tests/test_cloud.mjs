import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {makeWorker} from "../cloud/worker.mjs";
const root=new URL("../web/",import.meta.url);
const files={};
for(const path of ["config.json","data/index.json","data/issues/2000-01-01.json","data/issues/2000-01-02.json","assets/wallpaper.svg"]){files["/"+path]={mime:"application/json",data:(await readFile(new URL(path,root))).toString("base64")}}
const worker=makeWorker(files),map=new Map();
const env={BUCKET:{get:async k=>map.has(k)?{json:async()=>JSON.parse(map.get(k))}:null,put:async(k,v)=>map.set(k,v),list:async({prefix})=>({objects:[...map.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false})}};
const origin="https://example.test";
async function req(path,body,headers={}){const r=await worker.fetch(new Request(origin+path,body?{method:"POST",body:JSON.stringify(body),headers:{"Content-Type":"application/json",...headers}}:{}),env);return {status:r.status,data:await r.json()}}
const config=(await req("/config.json")).data;const demo=await req("/data/issues/2000-01-02.json");assert.equal(demo.status,200);assert.equal(demo.data.sections.ai.papers.length,3);
const issue={date:"2026-01-03",sections:{learning:{notes:[{title:"Example",summary:"Example",link:"https://example.org/"}]}}};
assert.equal((await req("/api/issue",issue)).status,200);assert.deepEqual((await req("/data/issues/2026-01-03.json")).data,issue);
assert.ok((await req("/data/index.json")).data.includes(issue.date));assert.equal((await req("/api/settings",{config})).status,403);
const edited={...config,name:"New name"};const set=await req("/api/settings",{config:edited},{Origin:origin,"X-Settings-Token":"owner-private-origin"});assert.equal(set.status,200);assert.equal((await req("/config.json")).data.name,"New name");
const m=await req("/mcp",{jsonrpc:"2.0",id:1,method:"tools/list"});assert.equal(m.data.result.tools.length,4);
const saved=await req("/mcp",{jsonrpc:"2.0",id:1,method:"tools/call",params:{name:"save_issue",arguments:{issue_json:JSON.stringify({...issue,date:"2026-01-04"})}}});assert.equal(JSON.parse(saved.data.result.content[0].text).saved,true);
console.log("Cloud storage and MCP checks passed.");
