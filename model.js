(function(root){
'use strict';
const finite=v=>typeof v==='number'&&Number.isFinite(v);
const defaults={ppfd:1000,temp:28,air:28,rh:75,water:100,co2:420,area:100,exposure:100,parFactor:2.1,capacity:100};
const profiles={durian:[22,.05,28,12,1.2,2],palm:[25,.05,30,13,1.3,2],rubber:[24,.05,28,12,1.3,2],rice:[30,.055,28,12,1.4,2],maize:[38,.06,32,14,1.5,2.5]};
const params=['amax','alpha','opt','width','resp','vpdScale'];
const inputKeys=[...Object.keys(defaults),...params];
function sat(t){return .6108*Math.exp(17.27*t/(t+237.3))}
function calculate(p){if(inputKeys.some(k=>k!=='area'&&!finite(p[k])))return null;const vpd=Math.max(0,sat(p.temp)-sat(p.air)*p.rh/100);const fLight=1-Math.exp(-p.alpha*p.ppfd/p.amax),fTemp=Math.exp(-(((p.temp-p.opt)/p.width)**2)),k=p.c4?70:240,fCO2=Math.min(1.5,(p.co2/(p.co2+k))/(420/(420+k))),fWater=p.water/100,fVPD=1/(1+(vpd/p.vpdScale)**2),fCap=p.capacity/100;const gross=p.amax*fLight*fTemp*fCO2*fWater*fVPD*fCap,rd=p.resp*2**((p.temp-25)/10),net=gross-rd;const factors=[['Light availability',fLight],['Temperature',fTemp],['CO₂ availability',Math.min(1,fCO2)],['Water sufficiency',fWater],['Vapour-pressure deficit',fVPD],['Physiological capacity',fCap]].sort((a,b)=>a[1]-b[1]);return {gross,rd,net,vpd,uptake:finite(p.area)?net*p.area/10000*44*3.6:null,limiter:factors[0][0],factors};}
const api={defaults,profiles,params,inputKeys,sat,calculate};if(typeof module==='object'&&module.exports)module.exports=api;else root.PhotoSynModel=api;
})(typeof globalThis==='object'?globalThis:this);
