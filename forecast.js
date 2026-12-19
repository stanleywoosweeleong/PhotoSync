(function(root){
'use strict';
const finite=Number.isFinite;
function build(weather,p,calculate){
 if(!weather?.hourly?.time?.length)return null;
 const date=(weather.current?.time||weather.hourly.time[0]).slice(0,10);
 const h=weather.hourly, counts=new Map();
 h.time.forEach((t,i)=>{const a=counts.get(t)||[];a.push(i);counts.set(t,a)});
 const next=new Date(date+'T00:00:00Z');next.setUTCDate(next.getUTCDate()+1);
 const tomorrow=next.toISOString().slice(0,10);
 let cumulative=0,cumulativeLight=0,validHours=0;
 const rows=Array.from({length:24},(_,hour)=>{
  const end=hour===23?tomorrow+'T00:00':date+'T'+String(hour+1).padStart(2,'0')+':00';
  const indices=counts.get(end)||[],i=indices.length===1?indices[0]:-1;
  const radiation=h.shortwave_radiation?.[i],temp=h.temperature_2m?.[i],rh=h.relative_humidity_2m?.[i];
  const ppfd=finite(radiation)?Math.max(0,radiation)*p.parFactor*p.exposure/100:null;
  const r=[radiation,temp,rh,ppfd].every(finite)?calculate({...p,ppfd,temp,air:temp,rh}):null;
  const valid=!!r&&finite(r.net)&&finite(r.gross)&&finite(p.area);
  const carbon=valid?r.net*3600*44/1e6:null;
  const light=valid?ppfd*3600/1e6:null;
  if(valid)validHours++;
  cumulative=valid&&cumulative!==null?cumulative+carbon:null;
  cumulativeLight=valid&&cumulativeLight!==null?cumulativeLight+light:null;
  return {hour:hour+.5,start:hour,end:hour+1,label:String(hour).padStart(2,'0')+':00–'+String(hour+1).padStart(2,'0')+':00',ppfd:valid?ppfd:null,net:valid?r.net:null,gross:valid?r.gross:null,carbon,leafMg:valid?carbon*p.area/10:null,cumulative,cumulativeLeafMg:cumulative===null?null:cumulative*p.area/10};
 });
 return {date,rows,validHours,complete:validHours===24,daily:cumulative,dli:cumulativeLight,leafMg:cumulative===null?null:cumulative*p.area/10};
}
const api={build};if(typeof module==='object'&&module.exports)module.exports=api;else root.ForecastProjection=api;
})(typeof globalThis==='object'?globalThis:this);
