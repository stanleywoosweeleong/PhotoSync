/* Real tabs: each tab shows only its own sections. Remembers the last tab; supports #location, #report, #camera, #log and the back button. */
(function(){
'use strict';
const tabs=['location','report','camera','log'];
const buttons=[...document.querySelectorAll('.tabbar [data-tab]')];
const panels=[...document.querySelectorAll('main [data-tab]')];
const pick=v=>{v=String(v||'').replace(/^#/,'').replace(/-panel$/,'');return tabs.includes(v)?v:null};
let current=null;
function show(tab,{push=false,scroll=true}={}){
 tab=pick(tab)||'location';
 panels.forEach(p=>p.classList.toggle('tab-hidden',p.dataset.tab!==tab));
 buttons.forEach(b=>{const on=b.dataset.tab===tab;b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;b.classList.toggle('active',on)});
 try{localStorage.setItem('photosyn-tab',tab)}catch{}
 if(push&&location.hash!=='#'+tab)history.pushState({tab},'','#'+tab);
 if(scroll&&current!==tab)window.scrollTo(0,0);
 current=tab;
 // Charts measure their width when drawn; redraw now that this tab is visible.
 requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')));
}
buttons.forEach((b,i)=>{
 b.addEventListener('click',()=>show(b.dataset.tab,{push:true}));
 b.addEventListener('keydown',e=>{const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!d)return;e.preventDefault();const n=buttons[(i+d+buttons.length)%buttons.length];n.focus();show(n.dataset.tab,{push:true})});
});
window.addEventListener('popstate',()=>show(pick(location.hash)||'location'));
window.addEventListener('hashchange',()=>{const t=pick(location.hash);if(t&&t!==current)show(t)});
let saved=null;try{saved=localStorage.getItem('photosyn-tab')}catch{}
const start=pick(location.hash)||pick(saved)||'location';
if(location.hash&&pick(location.hash)&&location.hash!=='#'+start)history.replaceState(null,'','#'+start);
show(start,{scroll:false});
})();
