/* Daily carbon verdict (Report tab) and the selected-hour gain/loss line (Location tab).
   Display only: uses ForecastProjection.build and the model unchanged. */
(function(root){
'use strict';
const finite=Number.isFinite;
function stale(weather,date){if(!weather.fetchedAt||Date.now()-weather.fetchedAt>3*3600000)return true;try{return new Intl.DateTimeFormat('en-CA',{timeZone:weather.timezone||undefined,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())!==date}catch{return false}}
 const SUGAR_PER_CO2=30/44; // g carbohydrate (CH₂O) per g CO₂ fixed
const advice={
 'Light availability':'Cloud or low light. This is normal weather, so there is nothing to do.',
 'Heat':'The leaves slow down in the hottest hours. Keeping the soil moist and mulched helps the tree cope.',
 'Cool temperature':'Cool weather slows the leaves. Nothing to do; they recover as it warms up.',
 'Vapour-pressure deficit':'Dry air makes the leaves close their pores around midday to save water. Keeping the soil moist and mulched helps.',
 'Water sufficiency':'Your water setting held it back. If the soil really is dry, watering will help.',
 'Physiological capacity':'Your leaf health setting held it back. Damaged or diseased leaves make less sugar.',
 'CO₂ availability':'CO₂ level held it back. There is nothing practical to change in the field.'
};
// Most important limiter in daylight: each hour's limiter weighted by its light.
function mainLimiter(rows,p){
 const score=new Map();
 for(const r of rows){if(!finite(r.ppfd)||r.ppfd<=0||!r.limiter)continue;let name=r.limiter;if(name==='Temperature')name=finite(r.temp)&&finite(p.opt)&&r.temp<p.opt?'Cool temperature':'Heat';score.set(name,(score.get(name)||0)+r.ppfd)}
 let best=null,top=-1;for(const [k,v] of score)if(v>top){top=v;best=k}
 return best;
}
function verdict(weather,p){
 if(!weather?.hourly?.time?.length)return {state:'none',reason:'Load today’s weather on the Location tab to get a verdict.'};
 const f=root.ForecastProjection.build(weather,p,root.PhotoSynModel.calculate);
 const inputsOk=root.PhotoSynModel.inputKeys.filter(k=>!['ppfd','temp','air','rh','area'].includes(k)).every(k=>finite(p[k]));
 if(!f||!inputsOk)return {state:'none',reason:'No verdict: complete all calculation inputs on the Location tab.'};
 // Loud failure over stale data: a forecast from hours ago or an earlier day gives no verdict.
 if(stale(weather,f.date))return {state:'none',reason:'No verdict: this forecast is out of date. Refresh it on the Location tab.'};
 if(!f.complete||!f.balance||!finite(f.daily))return {state:'none',reason:'No verdict: the forecast is missing '+(24-f.validHours)+' of 24 hours, so the day cannot be added up. Try Refresh or another weather model.'};
 const state=f.balance==='surplus'?'gain':f.balance==='deficit'?'deficit':'even';
 return {state,co2:f.daily,sugar:f.daily*SUGAR_PER_CO2,limiter:mainLimiter(f.rows,p),date:f.date};
}
const headline={gain:'Carbon gain',even:'Break-even',deficit:'Carbon deficit',none:'No verdict yet'};
const meaning={gain:'Today the leaves make more sugar than they burn.',even:'Today the leaves make about as much sugar as they burn.',deficit:'Today the leaves burn more sugar than they make.'};
const signed=(v,n)=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(n);
function render(weather,p){
 const el=id=>document.getElementById(id),card=el('verdictCard');if(!card)return;
 const v=verdict(weather,p);
 card.dataset.state=v.state;
 el('verdictHeadline').textContent=headline[v.state];
 el('verdictMeaning').textContent=v.state==='none'?v.reason:meaning[v.state];
 const has=v.state!=='none';
 el('verdictAmount').classList.toggle('hidden',!has);el('verdictWhy').classList.toggle('hidden',!has||!v.limiter);
 if(!has)return;
 el('verdictSugar').textContent=signed(v.sugar,1)+' g sugar per m² of leaf today';
 el('verdictCo2').textContent='Same as '+signed(v.co2,2)+' g CO₂ per m² of leaf';
 if(v.limiter){el('verdictLimiter').textContent='What held it back most: '+v.limiter;el('verdictAdvice').textContent=advice[v.limiter]||''}
}
// Selected-hour line under the net result.
function now(result,p,hasWeather){
 const el=document.getElementById('nowLine');if(!el)return;
 if(!result||!finite(result.net)){el.textContent='';el.dataset.state='';return}
 const gaining=result.net>0;
 el.dataset.state=gaining?'gain':'loss';
 el.textContent=hasWeather
  ?(gaining?'At the selected hour the leaf is gaining sugar.':p.ppfd<=0?'At the selected hour it is dark, so the leaf is burning a little sugar. That is normal at night.':'At the selected hour the leaf is burning more sugar than it makes.')
  :(gaining?'With these inputs the leaf is gaining sugar.':'With these inputs the leaf is burning more sugar than it makes.');
}
root.PhotoSynVerdict={verdict,render,now,mainLimiter};
})(typeof window==='object'?window:globalThis);
