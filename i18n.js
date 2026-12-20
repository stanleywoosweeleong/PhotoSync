/* Local-only language selection. Does not modify input values or stored records. */
(function(root){
'use strict';
const messages=root.PhotoSynMessages, supported=['en','zh','ms'], LABELS={en:'EN',zh:'中文',ms:'BM'};
let language='en';try{const saved=localStorage.getItem('photosyn-language');if(supported.includes(saved))language=saved}catch{}
const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const templates=Object.keys(messages).filter(k=>/\{\w+\}/.test(k)).map(key=>{
 const names=[];let last=0,pattern='^';
 for(const m of key.matchAll(/\{(\w+)\}/g)){pattern+=escape(key.slice(last,m.index))+'(.+?)';names.push(m[1]);last=m.index+m[0].length}
 return {key,names,re:new RegExp(pattern+escape(key.slice(last))+'$','s')};
});
// Complete known sentences may be combined by calibration warnings. Never
// replace individual words inside unknown text (e.g. provider error details).
const sentences=Object.keys(messages).filter(k=>/[.!?]$/.test(k)&&!k.includes('{')).sort((a,b)=>b.length-a.length);
function t(source,depth=0){
 if(typeof source!=='string'||language==='en')return source;
 const trimmed=source.trim(),entry=messages[trimmed];
 let translated=entry?.[language];
 if(!translated&&depth<3){for(const item of templates){const m=trimmed.match(item.re);if(m){translated=messages[item.key][language].replace(/\{(\w+)\}/g,(_,name)=>t(m[item.names.indexOf(name)+1],depth+1));break}}}
 if(!translated&&depth<3&&trimmed.includes(' · '))translated=trimmed.split(' · ').map(part=>t(part,depth+1)).join(' · ');
 if(!translated){
  // Translate combined complete messages while preserving unknown diagnostics.
  let remaining=trimmed,parts=[];
  while(remaining){const key=sentences.find(s=>remaining.startsWith(s));if(!key)break;parts.push(messages[key][language]);remaining=remaining.slice(key.length).trimStart()}
  if(parts.length)translated=parts.join(' ')+(remaining?' '+remaining:'');
 }
 if(!translated)return source;
 return source.slice(0,source.indexOf(trimmed))+translated+source.slice(source.indexOf(trimmed)+trimmed.length);
}
const textState=new WeakMap(),attributeState=new WeakMap();
let observer;
function skip(el){return !el||!!el.closest('script,style,[data-i18n-skip]')}
function apply(){
 if(!root.document)return;
 observer?.disconnect();
 const walker=document.createTreeWalker(document.documentElement,NodeFilter.SHOW_TEXT);
 let node;
 while(node=walker.nextNode()){
  if(skip(node.parentElement)||!node.nodeValue.trim())continue;
  const prev=textState.get(node),source=prev&&node.nodeValue===prev.output?prev.source:node.nodeValue,output=t(source);
  textState.set(node,{source,output});if(node.nodeValue!==output)node.nodeValue=output;
 }
 document.querySelectorAll('[aria-label],[placeholder],[title],meta[name="description"]').forEach(el=>{
  // The selector keeps native language names; its accessible label is translated.
  if(skip(el)&&el.id!=='langBtn')return;
  const state=attributeState.get(el)||{};
  ['aria-label','placeholder','title',...(el.matches('meta[name="description"]')?['content']:[])].forEach(attr=>{
   if(!el.hasAttribute(attr))return;const value=el.getAttribute(attr),prev=state[attr],source=prev&&value===prev.output?prev.source:value,output=t(source);state[attr]={source,output};if(value!==output)el.setAttribute(attr,output);
  });attributeState.set(el,state);
 });
 document.documentElement.lang=language==='zh'?'zh-Hans':language;
 const label=document.getElementById('langLabel');if(label)label.textContent=LABELS[language];
 observer?.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-label','placeholder','title','content']});
}
function storedLanguage(){try{return localStorage.getItem('photosyn-language')}catch{return null}}
function setLanguage(value){if(!supported.includes(value))return;language=value;try{localStorage.setItem('photosyn-language',value)}catch{}apply();root.dispatchEvent(new Event('photosyn-language-change'));}
root.PhotoSynI18n={t,apply,setLanguage,getLanguage:()=>language,locale:()=>language==='zh'?'zh-CN':language==='ms'?'ms-MY':'en-GB'};
if(root.document){
 observer=new MutationObserver(apply);
 const pick=document.getElementById('langpick');
 // Show or hide the full-screen language picker; the app behind it is inert.
 const showPick=on=>{if(!pick)return;pick.hidden=!on;document.documentElement.classList.toggle('picking',on);document.querySelectorAll('body>header,body>nav,body>main,body>footer').forEach(n=>n.inert=on);if(on)pick.focus();};
 document.getElementById('langBtn')?.addEventListener('click',()=>showPick(true));
 pick?.addEventListener('click',e=>{const b=e.target.closest('[data-lang]');if(!b)return;setLanguage(b.dataset.lang);showPick(false);window.scrollTo(0,0);});
 pick?.addEventListener('keydown',e=>{if(e.key==='Escape'&&supported.includes(storedLanguage()))showPick(false);});
 apply();
 // First launch (nothing valid saved): ask before the app is used.
 showPick(!supported.includes(storedLanguage()));
}
})(typeof window==='object'?window:globalThis);
