(function(root){
'use strict';
const finite=Number.isFinite;
function build(weather,p,model){
 const forecast=root.ForecastProjection.build(weather,p,root.PhotoSynModel.calculate);
 if(!forecast)return null;
 const index=weather.daily?.time?.indexOf(forecast.date)??-1;
 const day=key=>{const v=weather.daily?.[key]?.[index];return finite(v)?v:null};
 const periods=[['Morning',6,12],['Afternoon',12,18],['Evening',18,24]].map(([name,start,end])=>{const rows=forecast.rows.filter(r=>r.start>=start&&r.start<end);return{name,start,end,carbon:rows.length===end-start&&rows.every(r=>finite(r.carbon))?rows.reduce((s,r)=>s+r.carbon,0):null}});
 const vpds=forecast.rows.map(r=>r.vpd).filter(finite);
 const advice=[];
 if(forecast.balance==='deficit')advice.push('Projected leaf deficit: check sustained shade, plant condition and the model assumptions before taking action.');
 if(vpds.some(v=>v>=2))advice.push('Some hours have VPD at or above 2 kPa. Check leaf condition and soil moisture; this is a screening flag, not a crop-specific irrigation threshold.');
 if(day('precipitation_sum')>=5)advice.push('Rain is forecast. Verify actual rainfall and soil moisture before changing irrigation.');
 advice.push('Plan field checks around the predicted uptake windows and inspect representative leaves.');
 return{...forecast,model,crop:p.crop,periods,advice,rain:day('precipitation_sum'),et0:day('et0_fao_evapotranspiration'),maxVpd:vpds.length?Math.max(...vpds):null};
}
function render(weather,p,model){
 const el=id=>document.getElementById(id),fmt=(v,n=2)=>finite(v)?v.toFixed(n):'—',r=build(weather,p,model);
 // Rain, ET₀, VPD, period totals and advice share the daily report panel; status lines there come from the forecast panel.
 const stale=!!r&&r.complete&&Date.now()-(weather.fetchedAt||Date.now())>3*3600000;
 el('briefingStatus').textContent=stale?'Forecast is over three hours old. Refresh before making field decisions.':'';
 el('briefingStatus').classList.toggle('hidden',!stale);
 el('briefingRain').textContent=fmt(r?.rain,1);el('briefingEt0').textContent=fmt(r?.et0,1);el('briefingVpd').textContent=fmt(r?.maxVpd);
 el('briefingPeriods').replaceChildren();el('briefingAdvice').replaceChildren();
 if(!r)return;
 for(const period of r.periods){const li=document.createElement('li');li.textContent=period.name+' · '+period.start+':00–'+period.end+':00 · '+fmt(period.carbon)+' g CO₂/m²';el('briefingPeriods').append(li)}
 for(const message of r.advice){const li=document.createElement('li');li.textContent=message;el('briefingAdvice').append(li)}
}
root.PhotoSynBriefing={build,render};
})(typeof window==='object'?window:globalThis);
