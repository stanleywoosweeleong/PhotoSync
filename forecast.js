(function(root){
'use strict';
const finite=Number.isFinite;
function compensation(p,calculate){
 const dark=calculate({...p,ppfd:0}),bright=calculate({...p,ppfd:1000000});
 if(!dark||!bright||!finite(dark.net)||!finite(bright.net))return null;
 if(dark.net>=0)return 0;
 if(bright.net<=0)return null;
 let low=0,high=1000000;
 for(let i=0;i<40;i++){const mid=(low+high)/2;const r=calculate({...p,ppfd:mid});if(!r||!finite(r.net))return null;if(r.net>0)high=mid;else low=mid}
 return (low+high)/2;
}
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
  const valid=!!r&&finite(r.net)&&finite(r.gross),hasArea=finite(p.area);
  const carbon=valid?r.net*3600*44/1e6:null;
  const light=valid?ppfd*3600/1e6:null;
  if(valid)validHours++;
  cumulative=valid&&cumulative!==null?cumulative+carbon:null;
  cumulativeLight=valid&&cumulativeLight!==null?cumulativeLight+light:null;
  return {vpd:valid?r.vpd:null,temp:valid?temp:null,limiter:valid?r.limiter:null,cloud:finite(h.cloud_cover?.[i])?h.cloud_cover[i]:null,compensation:valid?compensation({...p,temp,air:temp,rh},calculate):null,hour:hour+.5,start:hour,end:hour+1,label:String(hour).padStart(2,'0')+':00–'+String(hour+1).padStart(2,'0')+':00',ppfd:valid?ppfd:null,net:valid?r.net:null,gross:valid?r.gross:null,carbon,leafMg:valid&&hasArea?carbon*p.area/10:null,cumulative,cumulativeLeafMg:cumulative===null||!hasArea?null:cumulative*p.area/10};
 });
 const dayIndex=weather.daily?.time?.indexOf(date)??-1;
 const solar=key=>{const value=weather.daily?.[key]?.[dayIndex];return typeof value==='string'&&value.startsWith(date+'T')&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)?value.slice(11,16):null};
 const windows=[];
 for(const row of rows){if(finite(row.net)&&row.net>0.000001){const last=windows[windows.length-1];if(last&&last.end===row.start)last.end=row.end;else windows.push({start:row.start,end:row.end})}}
 const balance=validHours!==24?null:Math.abs(cumulative)<0.005?'balanced':cumulative>0?'surplus':'deficit';
 return {date,rows,sunrise:solar('sunrise'),sunset:solar('sunset'),windows,balance,validHours,complete:validHours===24,daily:cumulative,dli:cumulativeLight,leafMg:cumulative===null||!finite(p.area)?null:cumulative*p.area/10};
}
const api={build,compensation};if(typeof module==='object'&&module.exports)module.exports=api;else root.ForecastProjection=api;
})(typeof globalThis==='object'?globalThis:this);
