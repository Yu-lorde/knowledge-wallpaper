/* Shared topic contract; older research/notes configurations remain readable. */
const KnowledgeTypes = (() => {
 const groups = Object.freeze([
  Object.freeze({key:"papers",id:"p",label:"论文",countLabel:"论文数",heading:"研究论文"}),
  Object.freeze({key:"news",id:"n",label:"新闻",countLabel:"新闻数",heading:"行业新闻"}),
  Object.freeze({key:"notes",id:"k",label:"知识笔记",countLabel:"知识点数",heading:"知识笔记"})
 ]);
 function selected(topic){
  if(!topic || typeof topic!=="object")throw Error("栏目配置无效");
  const values=Object.hasOwn(topic,"contentTypes")?topic.contentTypes:topic.kind==="research"?["papers","news"]:topic.kind==="notes"?["notes"]:null;
  if(!Array.isArray(values)||values.length<1||values.length>groups.length||new Set(values).size!==values.length||values.some(v=>!groups.some(g=>g.key===v)))throw Error("每个栏目至少选择一种有效内容类型");
  return groups.filter(g=>values.includes(g.key));
 }
 function keys(topic){return selected(topic).map(g=>g.key)}
 function normalize(topic){const out={...topic,contentTypes:keys(topic)};delete out.kind;return out}
 return Object.freeze({groups,selected,keys,normalize});
})();
