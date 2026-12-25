// Deploy only behind a confirmed owner-private Sites access boundary.
const json=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"}});
const dateOK=d=>typeof d==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!isNaN(Date.parse(d))&&new Date(d+"T00:00:00Z").toISOString().slice(0,10)===d;
const https=s=>{try{let u=new URL(s);return u.protocol==="https:"&&!u.username&&!u.password&&!!u.hostname}catch{return false}};
const bytes=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
const CONTENT_GROUPS=["papers","news","notes"];
function selectedGroups(t){
 const values=Object.hasOwn(t,"contentTypes")?t.contentTypes:t.kind==="research"?["papers","news"]:t.kind==="notes"?["notes"]:null;
 if(!Array.isArray(values)||values.length<1||values.length>CONTENT_GROUPS.length||new Set(values).size!==values.length||values.some(g=>!CONTENT_GROUPS.includes(g)))throw Error("Select at least one unique content type: papers, news, notes");
 return CONTENT_GROUPS.filter(g=>values.includes(g))
}
function makeWorker(files){
 const baseConfig=JSON.parse(new TextDecoder().decode(bytes(files["/config.json"].data)));
 const demoDates=JSON.parse(new TextDecoder().decode(bytes(files["/data/index.json"].data)));
 const readJSON=async(env,k,fallback)=>{const o=await env.BUCKET.get(k);return o?await o.json():fallback};
 const getConfig=env=>readJSON(env,"config.json",baseConfig);
 async function listDates(env){let found=[...demoDates],cursor;do{const page=await env.BUCKET.list({prefix:"issues/",cursor});found.push(...page.objects.map(o=>o.key.slice(7,-5)).filter(dateOK));cursor=page.truncated?page.cursor:undefined}while(cursor);return [...new Set(found)].sort().reverse()}
 async function getIssue(env,date){if(!date)date=(await listDates(env))[0];if(!dateOK(date))return null;const f=files["/data/issues/"+date+".json"];return readJSON(env,"issues/"+date+".json",f?JSON.parse(new TextDecoder().decode(bytes(f.data))):null)}
 function validateIssue(value,config){
  if(!value||!dateOK(value.date)||!value.sections||typeof value.sections!=="object"||Array.isArray(value.sections)||JSON.stringify(value).length>250000)throw Error("Issue date/sections invalid");
  const spec=new Map(config.topics.map(t=>[t.id,selectedGroups(t)]));
  for(const [k,section] of Object.entries(value.sections)){
   if(!spec.has(k)||!section||typeof section!=="object"||Array.isArray(section))throw Error("Unknown or invalid topic: "+k);
   const groups=spec.get(k);
   if(Object.keys(section).some(g=>g!=="recommendation"&&!groups.includes(g))||("recommendation" in section&&typeof section.recommendation!=="string"))throw Error("Unexpected field in "+k);
   for(const g of groups){const rows=section[g];if(!Array.isArray(rows)||rows.length>20||rows.some(x=>!x||typeof x.title!=="string"||!x.title.trim()||typeof x.summary!=="string"||!x.summary.trim()||!https(x.link)||x.project&&!https(x.project)))throw Error("Invalid article array: "+k+"."+g)}
  }
 }
 async function saveIssue(env,value,replace=false){
  validateIssue(value,await getConfig(env));const old=await getIssue(env,value.date);
  if(old&&JSON.stringify(old)!==JSON.stringify(value)&&!replace)throw Error("Existing date differs; set replace only for an intentional correction");
  await env.BUCKET.put("issues/"+value.date+".json",JSON.stringify(value),{httpMetadata:{contentType:"application/json"}});
  const check=await getIssue(env,value.date);if(JSON.stringify(check)!==JSON.stringify(value))throw Error("Readback failed");
  return {saved:true,date:value.date,counts:Object.fromEntries(Object.entries(value.sections).map(([k,v])=>[k,(v.papers?.length||0)+(v.news?.length||0)+(v.notes?.length||0)]))};
 }
 const str=(x,max)=>{if(typeof x!=="string"||!x.trim()||x.length>max)throw Error("Invalid text");return x.trim()};
 const num=(x,lo,hi)=>{if(!Number.isInteger(x)||x<lo||x>hi)throw Error("Invalid number");return x};
 async function saveSettings(env,payload){
  const c=payload?.config;if(!c||!c.artwork||!c.theme||!Array.isArray(c.topics)||c.topics.length<1||c.topics.length>8)throw Error("Invalid configuration");
  const a=c.artwork,th=c.theme;
  if(!["contain","cover"].includes(a.fit)||!["serif","sans"].includes(th.font))throw Error("Invalid appearance");
  const theme={font:th.font};for(const k of ["accent","paper","news","artBackground"]){if(typeof th[k]!=="string"||!/^#[0-9a-fA-F]{6}$/.test(th[k]))throw Error("Invalid color");theme[k]=th[k]}
  const seen=new Set(),topics=c.topics.map(t=>{
   if(!t||typeof t.id!=="string"||!/^[-a-z0-9]{1,32}$/.test(t.id)||seen.has(t.id))throw Error("Invalid or duplicate topic id");
   seen.add(t.id);const groups=selectedGroups(t),label=str(t.label,20),out={id:t.id,label,title:str(t.title||label+"日报",45),eyebrow:str(t.eyebrow||"KNOWLEDGE JOURNAL",60),contentTypes:groups};
   for(const g of groups){const k=g+"Count";out[k]=num(t[k]??3,1,20)}return out
  });
  let path=a.file,pending=null;
  if(payload.image!=null){
   const m=typeof payload.image==="string"&&payload.image.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/);if(!m)throw Error("PNG/JPG/WebP required");const raw=bytes(m[2]);if(!raw.length||raw.length>5*1024*1024)throw Error("Image exceeds 5 MB");
   const kind=m[1],valid=kind==="png"?raw.slice(0,8).join(",")==="137,80,78,71,13,10,26,10":kind==="jpeg"?raw.slice(0,3).join(",")==="255,216,255":String.fromCharCode(...raw.slice(0,4))==="RIFF"&&String.fromCharCode(...raw.slice(8,12))==="WEBP";if(!valid)throw Error("Invalid image signature");
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",raw))).map(x=>x.toString(16).padStart(2,"0")).join("").slice(0,16);path="assets/custom-"+hash+"."+(kind==="jpeg"?"jpg":kind);pending={path,raw,mime:"image/"+kind};
  }else if(typeof path!=="string"||!/^assets\/[A-Za-z0-9_.-]+$/.test(path)||path.includes("..")||(!files["/"+path]&&!await env.BUCKET.get(path)))throw Error("Invalid artwork path");
  const out={name:str(c.name,60),refreshSeconds:num(c.refreshSeconds,30,3600),artwork:{file:path,fit:a.fit,widthPercent:num(a.widthPercent,20,70)},theme,topics};
  if(pending)await env.BUCKET.put(pending.path,pending.raw,{httpMetadata:{contentType:pending.mime}});
  await env.BUCKET.put("config.json",JSON.stringify(out),{httpMetadata:{contentType:"application/json"}});
  if(JSON.stringify(await getConfig(env))!==JSON.stringify(out))throw Error("Settings readback failed");
  return {saved:true,config:out};
 }
 const toolSchema=[
  {name:"get_config",description:"Read this private wallpaper's configured topics and appearance.",inputSchema:{type:"object",properties:{}}},
  {name:"list_issue_dates",description:"List dated issues newest first.",inputSchema:{type:"object",properties:{}}},
  {name:"get_issue",description:"Read issue by date or latest.",inputSchema:{type:"object",properties:{date:{type:"string"}}}},
  {name:"save_issue",description:"Save and verify one private daily issue. issue_json must be a JSON string matching the template schema. Replace only to correct an existing date.",inputSchema:{type:"object",required:["issue_json"],properties:{issue_json:{type:"string"},replace:{type:"boolean"}}}}
 ];
 async function mcp(req,env){const q=await req.json();let result;if(q.method==="server/discover")result={supportedVersions:["2026-07-28"],capabilities:{tools:{}}};else if(q.method==="tools/list")result={tools:toolSchema};else if(q.method==="tools/call"){try{const a=q.params?.arguments||{};let v;switch(q.params?.name){case"get_config":v=await getConfig(env);break;case"list_issue_dates":v=await listDates(env);break;case"get_issue":v=await getIssue(env,a.date);break;case"save_issue":v=await saveIssue(env,JSON.parse(a.issue_json),a.replace===true);break;default:throw Error("Unknown tool")}result={content:[{type:"text",text:JSON.stringify(v)}]}}catch(e){result={isError:true,content:[{type:"text",text:String(e.message)}]}}}else return json({jsonrpc:"2.0",id:q.id,error:{code:-32601,message:"Method not found"}});return json({jsonrpc:"2.0",id:q.id,result})}
 return {async fetch(req,env){
  try{
   const u=new URL(req.url),p=u.pathname==="/"?"/index.html":u.pathname;
   if(p==="/mcp"&&req.method==="POST")return mcp(req,env);
   if(p==="/api/settings-token"&&req.method==="GET")return json({token:"owner-private-origin"});
   if(p==="/api/settings"&&req.method==="POST"){
    if(req.headers.get("origin")!==u.origin||req.headers.get("X-Settings-Token")!=="owner-private-origin"||!req.headers.get("content-type")?.startsWith("application/json"))return json({error:"Same-origin required"},403);
    const raw=await req.text();if(raw.length>8*1024*1024)return json({error:"Request too large"},413);return json(await saveSettings(env,JSON.parse(raw)))
   }
   if(p==="/api/issue"&&req.method==="POST"){const d=await req.text();if(d.length>250000)return json({error:"Issue too large"},413);const v=JSON.parse(d);return json(await saveIssue(env,v.issue||v,v.replace===true))}
   if(req.method!=="GET")return json({error:"Not found"},404);
   if(p==="/config.json")return json(await getConfig(env));if(p==="/data/index.json")return json(await listDates(env));
   if(p.startsWith("/data/issues/")&&p.endsWith(".json")){const d=await getIssue(env,p.slice(13,-5));return d?json(d):json({error:"Not found"},404)}
   if(/^\/assets\/custom-[0-9a-f]{16}\.(jpg|png|webp)$/.test(p)){const v=await env.BUCKET.get(p.slice(1));return v?new Response(v.body,{headers:{"content-type":v.httpMetadata?.contentType||"application/octet-stream","cache-control":"private,max-age=31536000,immutable","x-content-type-options":"nosniff"}}):json({error:"Not found"},404)}
   const f=files[p];if(!f)return json({error:"Not found"},404);return new Response(bytes(f.data),{headers:{"content-type":f.mime,"cache-control":"no-store","x-content-type-options":"nosniff","x-frame-options":"SAMEORIGIN","referrer-policy":"no-referrer"}})
  }catch(e){return json({error:String(e.message||e)},400)}
 }};
}
export {makeWorker};
