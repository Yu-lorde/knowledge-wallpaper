
let current=null,mode="all",activeDate="",latestDate="",first=true,generation=0,loading=false,topic="",config=null;
const topics=Object.create(null);
function researchTopic(){return topics[topic]?.kind==="research"}
function topicData(){const data=current?.sections?.[topic];if(data||!isPreview)return data||null;
 const demo=(title)=>({title,summary:"这是预览占位内容。保存配置并生成日报后将显示真实资料。",source:"预览示意",link:"https://example.org/"});
 return researchTopic()?{recommendation:"栏目预览 · 真实数据将在更新后显示",papers:Array.from({length:Math.min(3,topics[topic].papersCount||3)},(_,i)=>demo("示例论文 "+(i+1))),news:Array.from({length:Math.min(3,topics[topic].newsCount||3)},(_,i)=>demo("示例新闻 "+(i+1)))}:{notes:Array.from({length:Math.min(3,topics[topic].notesCount||3)},(_,i)=>demo("示例知识 "+(i+1)))}}

function topicFavoriteEntries(){return Object.values(favorites).filter(v=>v&&v.item&&v.kind&&v.topic===topic)}
function favoriteKey(k,x){return topic+":"+k+":"+x.link+"#"+x.title}
const $=s=>document.querySelector(s);
const svgNS="http://www.w3.org/2000/svg";
function icon(path,box="0 0 24 24"){const s=document.createElementNS(svgNS,"svg");s.setAttribute("viewBox",box);s.setAttribute("aria-hidden","true");const p=document.createElementNS(svgNS,"path");p.setAttribute("d",path);p.setAttribute("stroke-linecap","round");p.setAttribute("stroke-linejoin","round");s.append(p);return s;}
function el(tag,cl,t){let x=document.createElement(tag);if(cl)x.className=cl;if(t!=null)x.textContent=t;return x;}
// Keep emphasis separate from stored article text. Match only literal text and render text nodes.
function emphasis(tag,cl,content,x,role){
 const value=String(content||""),out=el(tag,cl),spans=[];
 function add(phrase,kind){
  if(!phrase)return;const start=value.indexOf(phrase),end=start+phrase.length;
  if(start<0||spans.some(a=>start<a.end&&end>a.start))return;
  spans.push({start,end,kind});
 }
 const supplied=Array.isArray(x.highlights)?x.highlights.filter(v=>typeof v==="string"&&v.length>=2&&v.length<=45):[];
 const preferred=supplied.filter(v=>value.includes(v));
 if(role==="result"){
  // One principal comparison, then a second numerical fact at most.
  for(const term of preferred.slice(0,1))add(term,"mark");
 }else if(preferred.length){add(preferred[0],role==="summary"?"mark":"strong");}
 else{
  // New stories retain a light hierarchy even without explicit editorial keywords.
  const chunks=value.split(/[，；。！？、]/).map(v=>v.trim()).filter(v=>v.length>=5&&v.length<=24);
  const candidate=chunks.find(v=>/提升|降低|结合|通过|训练|控制|验证|开放|部署|感知|识别|预测|学习|共享|反馈|适配|导航|突破|推出|发布|新增/.test(v))||chunks[0];
  if(candidate&&role!=="result")add(candidate,role==="summary"?"mark":"strong");
 }
 let count=spans.filter(a=>a.kind==="mark").length;
 // Quantified results and meaningful units only, not dates or isolated identifiers.
 const metrics=/[0-9]+(?:[,.][0-9]+)*(?:%|\/[0-9]+|\s*(?:美元|万元|亿元|分钟|小时|毫秒|秒|公里|km|倍|台|项|次|条|人))(?:[–—~至到]\s*[0-9]+(?:[,.][0-9]+)*(?:%|\/[0-9]+|\s*(?:美元|万元|亿元|分钟|小时|毫秒|秒|公里|km|倍|台|项|次|条|人))?)?/g;
 for(const hit of value.matchAll(metrics)){
  if(count>=(role==="result"?3:1))break;
  const n=spans.length;add(hit[0],"mark");if(spans.length>n)count++;
 }
 spans.sort((a,b)=>a.start-b.start);
 let at=0;for(const a of spans){out.append(document.createTextNode(value.slice(at,a.start)),el(a.kind,a.kind==="mark"?"key-fact":"key-phrase",value.slice(a.start,a.end)));at=a.end;}
 out.append(document.createTextNode(value.slice(at)));return out;
}
function link(label,url){if(!String(url||"").startsWith("https://"))return null;let a=el("a",null,label);a.href=url;a.target="_blank";a.rel="noopener noreferrer";a.append(el("span","arrow","↗"));return a;}
let favorites={};try{const raw=JSON.parse(localStorage.getItem("knowledge-wallpaper-favorites-v1")||"{}");if(raw&&typeof raw==="object"&&!Array.isArray(raw))favorites=raw}catch(e){}
function count(id,n,animate=false){const x=$("#"+id);const prev=x.textContent;x.textContent=String(n);if(animate&&prev!==String(n)){x.classList.remove("flip");void x.offsetWidth;x.classList.add("flip");setTimeout(()=>x.classList.remove("flip"),340)}}
function saveFavorites(){try{localStorage.setItem("knowledge-wallpaper-favorites-v1",JSON.stringify(favorites));return true}catch(e){return false}}
function isSaved(k,x){return Object.prototype.hasOwnProperty.call(favorites,favoriteKey(k,x))}
function bookmarkButton(k,x,issueDate){const button=el("button","bookmark");button.type="button";button.append(icon("M7 4.5h10a1 1 0 0 1 1 1v14l-6-4-6 4v-14a1 1 0 0 1 1-1Z"));
 const state=()=>{const saved=isSaved(k,x);button.classList.toggle("saved",saved);button.setAttribute("aria-pressed",String(saved));button.setAttribute("aria-label",saved?"取消收藏":"收藏此条目");button.title=saved?"取消收藏":"收藏此条目"};state();
 button.onclick=()=>{const key=favoriteKey(k,x);if(isSaved(k,x))delete favorites[key];else favorites[key]={kind:k,item:x,date:issueDate,topic};saveFavorites();state();count("fc",topicFavoriteEntries().length,true);button.classList.remove("pop");void button.offsetWidth;button.classList.add("pop");setTimeout(()=>{button.classList.remove("pop");if(mode==="f"&&!isSaved(k,x))render()},320)};
 return button
}
// Hover previews use a short intent delay; an explicit activation pins the card.
const pinnedCards=new Set();
function bindFold(card,dt,summary,body,pinKey){
 let target=dt.open, motion=null, timer=null, inside=false, pinned=pinnedCards.has(pinKey);
 const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
 const hoverable=window.matchMedia("(hover: hover) and (pointer: fine)");
 const cancelTimer=()=>{if(timer!==null){clearTimeout(timer);timer=null;}};
 const syncPin=()=>{
  card.dataset.pinned=String(pinned);
  if(pinned)pinnedCards.add(pinKey);else pinnedCards.delete(pinKey);
  summary.title=pinned?"已固定展开，点击解除":"悬停预览，点击固定展开";
 };
 syncPin();
 const finish=()=>{
  dt.open=target;
  dt.style.removeProperty("height");
  dt.style.removeProperty("overflow");
  dt.removeAttribute("data-folding");
  body.inert=false;
  reduced.removeEventListener?.("change",onMotionChange);
 };
 const onMotionChange=()=>{if(reduced.matches&&motion){motion.cancel();motion=null;finish();}};
 const setTarget=next=>{
  if(!card.isConnected||target===next)return;
  target=next;
  const from=dt.getBoundingClientRect().height;
  if(motion){motion.cancel();motion=null;}
  if(reduced.matches||typeof dt.animate!=="function"){finish();return;}
  dt.style.removeProperty("height");
  dt.open=target;
  const to=dt.getBoundingClientRect().height;
  if(Math.abs(from-to)<1){finish();return;}
  dt.open=true;
  dt.dataset.folding=target?"open":"close";
  dt.style.overflow="hidden";
  dt.style.height=from+"px";
  body.inert=!target;
  const animation=dt.animate([{height:from+"px"},{height:to+"px"}],{
   duration:target?330:290,easing:"cubic-bezier(0.16,1,0.3,1)",fill:"both"
  });
  motion=animation;
  reduced.addEventListener?.("change",onMotionChange);
  animation.onfinish=()=>{
   if(motion!==animation)return;
   motion=null;
   finish();
   animation.cancel();
  };
 };
 const isMouse=e=>hoverable.matches&&(e.pointerType==="mouse"||e.pointerType==="pen");
 card.addEventListener("pointerenter",e=>{
  if(!isMouse(e))return;
  inside=true;cancelTimer();
  if(!pinned)timer=setTimeout(()=>{timer=null;if(inside&&!pinned)setTarget(true)},170);
 });
 card.addEventListener("pointerleave",e=>{
  if(!isMouse(e))return;
  inside=false;cancelTimer();
  if(!pinned)timer=setTimeout(()=>{timer=null;if(!inside&&!pinned)setTarget(false)},180);
 });
 summary.addEventListener("click",event=>{
  if(event.defaultPrevented||event.button>0)return;
  event.preventDefault();cancelTimer();
  pinned=!pinned;syncPin();
  // Mouse unpin keeps the transient preview until exit; keyboard and touch toggle immediately.
  setTarget(pinned||(event.detail>0&&hoverable.matches&&inside));
 });
}
function makeCard(k,x,i,issue){
 const card=el("article","card "+(k==="p"?"paper-card":k==="n"?"news-card":"paper-card knowledge-card")),dt=el("details");dt.dataset.key=issue+"|"+favoriteKey(k,x);dt.open=pinnedCards.has(dt.dataset.key);
 let sm=el("summary"),txt=el("div","cardcopy"),title=x.subtitle||x.title,sub=x.subtitle?x.title:(x.source||"");
 const headline=el("div","t");headline.append(el("span","chinese-title",title));if(x.subtitle&&x.title){headline.append(document.createTextNode(" · "),el("span","english-title",x.title));headline.title=title+" · "+x.title;}txt.append(headline);if(!x.subtitle&&x.source)txt.append(el("div","sub",x.source));txt.append(emphasis("div","excerpt",x.summary,x,"summary"));

 sm.append(el("span","num",String(i+1).padStart(2,"0")),txt,el("span","chevron"),el("span","pin-state","已固定"));dt.append(sm);
 let body=el("div","body");body.append(el("div","source",[x.date,x.source,mode==="f"?"收录于 "+issue:""].filter(Boolean).join(" · ")),emphasis("p","",x.summary,x,"summary"));
 if(x.method)body.append(el("div","fieldlabel",k==="k"?"举个例子":"核心方法"),emphasis("p","",x.method,x,"method"));if(x.result)body.append(el("div","fieldlabel",k==="k"?"理解与应用":"结果与局限"),emphasis("p","",x.result,x,"result"));let a=link("阅读原文",x.link);if(a)body.append(a);let b=link("项目主页",x.project);if(b)body.append(b);
 dt.append(body);card.append(dt,bookmarkButton(k,x,issue));bindFold(card,dt,sm,body,dt.dataset.key);return card;
}
function render(){
 const box=$("#items");box.replaceChildren();box.dataset.mode=mode;box.dataset.topic=topic;box.dataset.kind=topics[topic]?.kind;box.setAttribute("aria-busy","false");
 const research=researchTopic(), data=topicData(), notes=Array.isArray(data?.notes)?data.notes:[], saved=topicFavoriteEntries();
 $("#journal-label").textContent=topics[topic].eyebrow||config.name;$("#journal-title").textContent=topics[topic].title||topics[topic].label;$("#demo-label").hidden=!current?.demo;
 for(const b of document.querySelectorAll(".topic-switch button")){const active=b.dataset.topic===topic;b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active))}
 if(!research&&mode!=="f")mode="all";
 for(const id of ["all","p","n","f"]){const b=$("#"+id);b.classList.toggle("active",mode===id);b.setAttribute("aria-pressed",String(mode===id));b.hidden=!research&&(id==="p"||id==="n")}
 count("pc",data?.papers?.length||0);count("nc",data?.news?.length||0); count("fc",saved.length);
 $("#recbox").hidden=!research||!data?.recommendation;if(data?.recommendation)$("#rec").textContent=data.recommendation;
 if(current)$("#today").textContent=activeDate===latestDate?"最新一期":"历史记录";
 let groups;
 if(mode==="f") groups=research?[["p",saved.filter(v=>v.kind==="p")],["n",saved.filter(v=>v.kind==="n")]]:[["k",saved.filter(v=>v.kind==="k")]];
 else groups=research?[["p",(data?.papers||[]).map(item=>({item,date:activeDate}))],["n",(data?.news||[]).map(item=>({item,date:activeDate}))]]:[["k",notes.map(item=>({item,date:activeDate}))]];
 for(const [k,arr] of groups){
  if(mode!=="all"&&mode!=="f"&&mode!==k)continue;if(!arr.length)continue;
  const group=el("section","group"),heading=el("div","group-title");heading.append(el("span","",k==="p"?"研究论文":k==="n"?"行业新闻":topics[topic].label),el("span","group-count",arr.length+" 条"));group.append(heading);
  arr.forEach((v,i)=>group.append(makeCard(k,v.item,i,v.date)));box.append(group)
 }
 if(!box.querySelector(".card")){const empty=el("div","empty"),mark=icon("M6 4h12v16l-6-4-6 4Z");mark.setAttribute("fill","none");mark.setAttribute("stroke","currentColor");mark.setAttribute("stroke-width","1.4");empty.append(mark,el("span","",mode==="f"?"本栏目还没有收藏。点击右上角的小书签保存。":"这期暂无该栏目的内容，可切换其他日期或栏目。"));box.replaceChildren(empty)}
}
async function refresh(force=false){
 if(loading&&!force)return;const mine=++generation;loading=true;$("#reload").disabled=true;$("#status").textContent="正在同步…";
 try{const dr=await fetch("./data/index.json",{cache:"no-store"});if(!dr.ok)throw Error("无法获取日期");const ds=await dr.json();if(!Array.isArray(ds)||!ds.every(v=>/^\d{4}-\d{2}-\d{2}$/.test(v)))throw Error("日期索引格式错误");if(!ds.length)throw Error("还没有日报，请先导入数据");if(mine!==generation)return;const prev=latestDate;latestDate=ds[0];if(first||activeDate===prev||!ds.includes(activeDate))activeDate=latestDate;
 const sel=$("#archive");sel.replaceChildren(...ds.map(d=>{let o=el("option","",d);o.value=d;return o}));sel.value=activeDate;const r=await fetch("./data/issues/"+encodeURIComponent(activeDate)+".json",{cache:"no-store"});if(!r.ok)throw Error("无法加载日报");const d=await r.json();if(mine!==generation)return;
 if(force||JSON.stringify(d)!==JSON.stringify(current)){current=d;render()}$("#statusline").classList.remove("error");$("#status").textContent="已同步 · "+new Date().toLocaleTimeString("zh-CN",{hour:"2-digit",minute:"2-digit"});first=false;}
 catch(e){if(mine!==generation)return;$("#statusline").classList.add("error");$("#status").textContent="暂无法同步 · 请稍后刷新";if(!current)$("#items").textContent="加载失败，请确认本地服务和 data/index.json。"}finally{if(mine===generation){loading=false;$("#reload").disabled=false}}
}
$("#archive").onchange=e=>{activeDate=e.target.value;refresh(true)};
for(const id of ["p","n","all","f"])$("#"+id).onclick=()=>{mode=id;render()};
function chooseTopic(id){
 if(!Object.hasOwn(topics,id)||topic===id)return;
 topic=id;mode="all";try{if(!isPreview)localStorage.setItem("knowledge-wallpaper-topic-v1",id)}catch(e){}
 render();if(document.body.classList.contains("wallpaper"))$("main").scrollTop=0;
}
const isPreview=new URLSearchParams(location.search).get("preview")==="1";
function applyConfig(next,previewImage){
 const selected=topic;config=next;for(const k of Object.keys(topics))delete topics[k];
 if(!Array.isArray(config.topics)||!config.topics.length||config.topics.length>8)throw Error("配置须有1至8个栏目");
 const holder=$(".topic-switch");holder.replaceChildren();
 for(const x of config.topics){
  if(!x||!/^[-a-z0-9]{1,32}$/.test(x.id)||!["research","notes"].includes(x.kind)||typeof x.label!=="string"||Object.hasOwn(topics,x.id))throw Error("栏目配置无效");
  topics[x.id]=x;
  const b=el("button","");b.type="button";b.dataset.topic=x.id;b.setAttribute("aria-pressed","false");b.append(el("span","topic-mark"),document.createTextNode(x.label));b.onclick=()=>chooseTopic(x.id);holder.append(b)
 }
 topic=Object.hasOwn(topics,selected)?selected:config.topics[0].id;try{if(!selected&&!isPreview){const remembered=localStorage.getItem("knowledge-wallpaper-topic-v1");if(Object.hasOwn(topics,remembered))topic=remembered}}catch(e){}
 const root=document.documentElement;root.style.removeProperty("--journal-font");
 const hex=v=>typeof v==="string"&&/^#[0-9a-fA-F]{6}$/.test(v);
 for(const [k,v] of [["--paper-color",config.theme?.paper],["--news-color",config.theme?.news],["--art-bg",config.theme?.artBackground],["--blue",config.theme?.accent]])if(hex(v))root.style.setProperty(k,v);
 const ratio=Number(config.artwork?.widthPercent);if(Number.isFinite(ratio)&&ratio>=20&&ratio<=70)root.style.setProperty("--art-width",ratio+"%");
 if(["contain","cover"].includes(config.artwork?.fit))root.style.setProperty("--art-fit",config.artwork.fit);
 if(config.theme?.font==="sans")root.style.setProperty("--journal-font",'system-ui,"Microsoft YaHei UI","Noto Sans CJK SC",sans-serif');
 const art=$("#artwork");if(art&&typeof previewImage==="string"&&/^data:image\/(png|jpeg|webp);base64,/.test(previewImage))art.src=previewImage;else if(art&&typeof config.artwork?.file==="string"&&/^assets\/[a-zA-Z0-9_./-]+$/.test(config.artwork.file)&&!config.artwork.file.includes(".."))art.src="./"+config.artwork.file;
 if(typeof config.name==="string")document.title=config.name;
 $("#journal-label").textContent=topics[topic].eyebrow||config.name;$("#journal-title").textContent=topics[topic].title||topics[topic].label;
 const b=document.querySelector('.topic-switch button[data-topic="'+topic+'"]');if(b){b.classList.add("active");b.setAttribute("aria-pressed","true")}
}
async function configure(){const r=await fetch("./config.json",{cache:"no-store"});if(!r.ok)throw Error("配置无法读取");applyConfig(await r.json())}
if(isPreview&&parent!==window)window.addEventListener("message",event=>{if(event.origin!==location.origin||event.source!==parent||event.data?.type!=="wallpaper-preview")return;try{applyConfig(event.data.config,event.data.image);mode="all";render()}catch(e){$("#status").textContent="预览配置不完整"}});
$("#reload").onclick=()=>{if(config)refresh(true);else location.reload()};
if(document.body.classList.contains("wallpaper")){
 const pane=$("main"), controls=$("#wallpaper-scroll"), up=$("#paper-up"), down=$("#paper-down");
 const desktop=matchMedia("(min-width: 800px)"), reduce=matchMedia("(prefers-reduced-motion: reduce)");
 const updateScroll=()=>{
   const total=Math.max(0,pane.scrollHeight-pane.clientHeight);
   controls.hidden=!desktop.matches||total<3;
   up.disabled=pane.scrollTop<2;down.disabled=pane.scrollTop>=total-2;
   controls.style.setProperty("--scroll-position",String(total?Math.max(0,Math.min(18,pane.scrollTop/total*18)):0)+"px");
 };
 const move=direction=>pane.scrollBy({top:direction*Math.max(150,pane.clientHeight*.54),behavior:reduce.matches?"instant":"smooth"});
 up.addEventListener("click",()=>move(-1));down.addEventListener("click",()=>move(1));
 pane.addEventListener("scroll",updateScroll,{passive:true});window.addEventListener("resize",updateScroll,{passive:true});
 if(typeof ResizeObserver==="function"){const observer=new ResizeObserver(updateScroll);for(const target of [pane,$("header"),$("#items"),$("#recbox"),$("nav")])if(target)observer.observe(target)}
 else document.addEventListener("click",()=>setTimeout(updateScroll,350),{passive:true});
 updateScroll();
}
configure().then(()=>{if(isPreview&&parent!==window)parent.postMessage({type:"wallpaper-ready"},location.origin);refresh(true);setInterval(()=>refresh(),1000*Math.min(3600,Math.max(30,Number(config.refreshSeconds)||120)))}).catch(e=>{$("#statusline").classList.add("error");$("#status").textContent="配置无法加载";$("#items").textContent=e.message});
