"use strict";
const $=s=>document.querySelector(s), clone=x=>JSON.parse(JSON.stringify(x));
let config=null, pendingImage=null, saved=null, ready=false, timer=null, dirty=false, previewTopic=null;
const colorKeys=["accent","paper","news","artBackground"];
const palettes={morandi:["#315a7b","#315a7b","#80505b","#f3f1ed"],ink:["#454c45","#454c45","#77625b","#e7e9df"],rose:["#82576b","#536b89","#82576b","#f1e6e6"]};
function status(s,error=false){$("#status").textContent=s;$("#status").classList.toggle("error",error)}
function text(tag,value,cl){const e=document.createElement(tag);e.textContent=value;if(cl)e.className=cl;return e}
function preview(){if(!config||!ready)return;$("#preview").contentWindow.postMessage({type:"wallpaper-preview",config,image:pendingImage,topicId:previewTopic},location.origin)}
function changed(topicId=null){if(topicId)previewTopic=topicId;dirty=true;$("#save").disabled=false;clearTimeout(timer);timer=setTimeout(preview,90);status("尚未保存")}
function resize(){let x=$("#screen").clientWidth/1440;$("#preview").style.transform="scale("+x+")"}
new ResizeObserver(resize).observe($("#screen"));$("#preview").addEventListener("load",()=>{ready=true;resize();preview()});
window.addEventListener("message",e=>{if(e.origin===location.origin&&e.source===$("#preview").contentWindow&&e.data?.type==="wallpaper-ready"){ready=true;preview()}});
function fields(){
 $("#name").value=config.name;$("#ratio").value=config.artwork.widthPercent;$("#ratio-val").textContent=config.artwork.widthPercent+"%";$("#fit").value=config.artwork.fit;$("#font").value=config.theme.font;$("#refresh").value=config.refreshSeconds;$("#file-label").textContent=config.artwork.file.split("/").pop();
 for(const k of colorKeys){$("#"+k).value=config.theme[k];$("#"+k+"-val").textContent=config.theme[k].toUpperCase()}
 renderTopics();
}
function makeCount(t,key,label){const container=text("label",label),i=document.createElement("input");i.type="number";i.min=1;i.max=20;i.value=t[key]??3;i.setAttribute("aria-label",t.label+" "+label);i.oninput=()=>{t[key]=Number(i.value);changed(t.id)};container.append(i);return container}
function renderTopics(){
 const box=$("#topics");box.replaceChildren();$("#topic-count").textContent=config.topics.length+" / 8";$("#add-topic").disabled=config.topics.length>=8;
 config.topics.forEach((t,index)=>{const row=text("div","","topic"),bar=text("div","","topicbar"),input=document.createElement("input");input.value=t.label;input.maxLength=20;input.setAttribute("aria-label","栏目名称 "+(index+1));input.oninput=()=>{t.label=input.value;t.title=t.label+"日报";changed(t.id)};
 const up=text("button","↑","small");up.type="button";up.title="上移栏目";up.disabled=index===0;up.onclick=()=>{[config.topics[index-1],config.topics[index]]=[config.topics[index],config.topics[index-1]];renderTopics();changed()};
 const down=text("button","↓","small");down.type="button";down.title="下移栏目";down.disabled=index===config.topics.length-1;down.onclick=()=>{[config.topics[index],config.topics[index+1]]=[config.topics[index+1],config.topics[index]];renderTopics();changed()};
 const remove=text("button","×","small remove");remove.type="button";remove.title="移除栏目";remove.disabled=config.topics.length<=1;remove.onclick=()=>{config.topics.splice(index,1);renderTopics();changed()};bar.append(input,up,down,remove);row.append(bar,text("span","ID: "+t.id,"idview"));
 const selected=new Set(KnowledgeTypes.keys(t)),options=text("fieldset","","type-options");
 const legend=text("legend","内容类型 · 可多选","type-legend");options.append(legend);
 for(const g of KnowledgeTypes.groups){
  const label=text("label","","type-choice"),check=document.createElement("input");
  check.type="checkbox";check.id="type-"+t.id+"-"+g.key;check.checked=selected.has(g.key);
  check.setAttribute("aria-label",t.label+" "+g.label);check.disabled=check.checked&&selected.size===1;
  if(check.disabled)label.title="至少保留一种内容类型";
  check.onchange=()=>{if(check.checked)selected.add(g.key);else selected.delete(g.key);
   if(!selected.size){check.checked=true;return}
   t.contentTypes=KnowledgeTypes.groups.filter(x=>selected.has(x.key)).map(x=>x.key);delete t.kind;
   renderTopics();document.getElementById(check.id)?.focus();changed(t.id)
  };
  label.append(check,text("span",g.label));options.append(label);
 }
 row.append(options);
 const counts=text("div","","counts");for(const g of KnowledgeTypes.selected(t))counts.append(makeCount(t,g.key+"Count",g.countLabel));row.append(counts);box.append(row);
 });
}
$("#add-topic").onclick=()=>{let n=1;while(config.topics.some(t=>t.id==="topic-"+n))n++;config.topics.push({id:"topic-"+n,label:"新栏目 "+n,title:"新栏目 "+n+"日报",eyebrow:"KNOWLEDGE JOURNAL",contentTypes:["notes"],notesCount:3});renderTopics();changed("topic-"+n)};
for(const [id,field] of [["name","name"],["refresh","refreshSeconds"]])$("#"+id).oninput=()=>{config[field]=id==="refresh"?Number($("#"+id).value):$("#"+id).value;changed()};
$("#ratio").oninput=()=>{config.artwork.widthPercent=Number($("#ratio").value);$("#ratio-val").textContent=$("#ratio").value+"%";changed()};
$("#fit").onchange=()=>{config.artwork.fit=$("#fit").value;changed()};$("#font").onchange=()=>{config.theme.font=$("#font").value;changed()};
for(const k of colorKeys)$("#"+k).oninput=()=>{config.theme[k]=$("#"+k).value;$("#"+k+"-val").textContent=config.theme[k].toUpperCase();changed()};
for(const b of document.querySelectorAll("[data-palette]"))b.onclick=()=>{palettes[b.dataset.palette].forEach((v,i)=>config.theme[colorKeys[i]]=v);fields();changed()};
$("#image").onchange=()=>{const f=$("#image").files[0];if(!f)return;if(f.size>5*1024*1024||!["image/png","image/jpeg","image/webp"].includes(f.type)){status("请选择小于5MB的 PNG/JPG/WebP 图片。",true);return}let reader=new FileReader();reader.onload=()=>{pendingImage=String(reader.result);$("#file-label").textContent=f.name;changed()};reader.readAsDataURL(f)};
$("#reset-image").onclick=()=>{pendingImage=null;config.artwork.file="assets/wallpaper.svg";$("#file-label").textContent="默认山景";$("#image").value="";changed()};
if(!["127.0.0.1","localhost"].includes(location.hostname))$("#hosting-hint").textContent="云端站点：请确保仅本人访问；AI 定时任务可在电脑关闭时继续更新。";
$("#wallpaper-url").value=new URL("wallpaper.html",location.href).href.split("?")[0];
$("#copy").onclick=async()=>{try{await navigator.clipboard.writeText($("#wallpaper-url").value);status("已复制壁纸网址")}catch(e){$("#wallpaper-url").select();status("按 Ctrl+C 复制所选地址")}};
$("#save").onclick=async()=>{if(!config)return;$("#save").disabled=true;status("正在保存…");try{const key=await fetch("api/settings-token",{cache:"no-store"});if(!key.ok)throw Error("此预览无法写入；请启动本地服务再保存。");const {token}=await key.json();const r=await fetch("api/settings",{method:"POST",headers:{"Content-Type":"application/json","X-Settings-Token":token},body:JSON.stringify({config,image:pendingImage})});const d=await r.json();if(!r.ok||!d.saved)throw Error(d.error||"保存失败");config=d.config;saved=clone(config);pendingImage=null;dirty=false;fields();preview();status("设置已保存。请重新加载 Lively 壁纸。")}catch(e){$("#save").disabled=false;status(e.message,true)}};
window.addEventListener("beforeunload",e=>{if(dirty){e.preventDefault();e.returnValue="";}});
fetch("config.json",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("配置无法读取");return r.json()}).then(d=>{config={...d,topics:d.topics.map(KnowledgeTypes.normalize)};saved=clone(config);fields();ready=true;preview();status("已加载配置，修改后点击保存。")}).catch(e=>status(e.message,true));
