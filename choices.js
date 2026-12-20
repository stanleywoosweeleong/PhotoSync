/* Turns each <select data-choices> into a row of tappable rectangular buttons.
   The hidden select keeps its value and change event, so app logic, saved
   settings and Reset work unchanged. */
(function(){
'use strict';
const setter=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value');
function text(sel,opt){
 let s=opt.textContent;
 // Forecast hours read "2026-12-20 · 14:00"; the day is shown elsewhere.
 if(sel.dataset.choices==='hour'){const i=s.lastIndexOf(' · ');if(i>0)s=s.slice(i+3)}
 return s;
}
function sync(sel,box){
 box.querySelectorAll('button').forEach(b=>{const on=b.dataset.value===sel.value;b.setAttribute('aria-pressed',String(on));b.disabled=sel.disabled});
}
function build(sel,box){
 const opts=Array.from(sel.options).filter(o=>o.value!=='');
 box.replaceChildren();
 if(!opts.length){const p=document.createElement('p');p.className='choice-empty';p.textContent=sel.options[0]?sel.options[0].textContent:'';box.append(p);return}
 for(const o of opts){
  const b=document.createElement('button');b.type='button';b.className='choice';b.dataset.value=o.value;b.textContent=text(sel,o);
  b.addEventListener('click',()=>{if(sel.disabled||sel.value===o.value)return;setter.set.call(sel,o.value);sync(sel,box);sel.dispatchEvent(new Event('change',{bubbles:true}))});
  box.append(b);
 }
 sync(sel,box);
}
const boxes=new WeakMap();
// Code that sets select.value (Reset, saved settings, forecast hour) also moves the highlighted button.
Object.defineProperty(HTMLSelectElement.prototype,'value',{configurable:true,enumerable:setter.enumerable,get(){return setter.get.call(this)},set(v){setter.set.call(this,v);const box=boxes.get(this);if(box)sync(this,box)}});
document.querySelectorAll('select[data-choices]').forEach(sel=>{
 const box=document.querySelector('.choices[data-for="'+sel.id+'"]');if(!box)return;
 boxes.set(sel,box);
 build(sel,box);
 new MutationObserver(m=>{if(m.some(r=>r.type==='childList'||r.target!==sel||r.attributeName!=='disabled'))build(sel,box);else sync(sel,box)}).observe(sel,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['disabled']});
});
})();
