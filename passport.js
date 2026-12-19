/* X-Rite Passport Video: neutral-reference correction, not a 24-color profile. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.PassportCalibration=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const ANCHOR=.18;
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const decode=v=>{const c=clamp(v/255,0,1);return c<=.04045?c/12.92:((c+.055)/1.055)**2.4};
  const encode=v=>{const c=clamp(v,0,1);return 255*(c<=.0031308?12.92*c:1.055*c**(1/2.4)-.055)};
  const luminance=([r,g,b])=>.2126*r+.7152*g+.0722*b;
  const median=a=>quantile(a,.5);
  function quantile(a,q){const s=[...a].sort((x,y)=>x-y);return s[Math.floor((s.length-1)*q)]}
  function lab(linear){
    const [r,g,b]=linear;
    const x=(.4124564*r+.3575761*g+.1804375*b)/.95047,y=(.2126729*r+.7151522*g+.0721750*b),z=(.0193339*r+.1191920*g+.9503041*b)/1.08883;
    const f=t=>t>216/24389?Math.cbrt(t):(24389/27*t+16)/116;
    return [116*f(y)-16,500*(f(x)-f(y)),200*(f(y)-f(z))];
  }
  function sample(image,x,y){
    const {width:w,height:h,data}=image, radius=clamp(Math.round(Math.min(w,h)*.009),3,11);
    const rgb=[[],[],[]], lum=[];let clipped=0,n=0;
    for(let yy=Math.max(0,y-radius);yy<=Math.min(h-1,y+radius);yy++)for(let xx=Math.max(0,x-radius);xx<=Math.min(w-1,x+radius);xx++){
      if((xx-x)**2+(yy-y)**2>radius**2)continue;
      const i=(yy*w+xx)*4,px=[data[i],data[i+1],data[i+2]];
      if(data[i+3]<128)continue;
      px.forEach((v,k)=>rgb[k].push(v));lum.push(luminance(px));if(px.some(v=>v>=250))clipped++;n++;
    }
    if(n<10)throw Error('Tap the solid centre of a reference patch.');
    return {rgb:rgb.map(median),luma:median(lum),spread:quantile(lum,.9)-quantile(lum,.1),clipped:clipped/n,n};
  }
  function whiteResidual(rgb,gains){
    const corrected=rgb.map((v,i)=>decode(v)*gains[i]);
    const y=luminance(corrected);if(!(y>0))return null;
    const normalized=corrected.map(v=>v*ANCHOR/y);
    const [,a,b]=lab(normalized);return Math.hypot(a,b);
  }
  function calibrate(samples){
    if(samples.length!==3)throw Error('Select white, mid-grey and black in that order.');
    const [white,grey,black]=samples;
    if(white.luma<grey.luma+12||grey.luma<black.luma+12)throw Error('The three patches are not in brightness order. Tap white, then mid-grey, then black.');
    if(grey.spread>35||grey.clipped>.01||grey.rgb.some(v=>v<35||v>225))throw Error('The mid-grey patch is too dark, bright or uneven. Retake the photo or tap its solid centre.');
    const gains=grey.rgb.map(v=>ANCHOR/decode(v));
    if(gains.some(v=>v<.15||v>8))throw Error('The required correction is too large. Retake under more even illumination.');
    const warnings=[];
    if(white.clipped>.02)warnings.push('White reference has clipped highlights; retake with less exposure.');
    if(white.spread>25)warnings.push('White reference is uneven; check for glare or shadows.');
    if(black.spread>22||black.luma>75)warnings.push('Black reference is bright or uneven; check reflections on its glossy surface.');
    const residual=white.clipped>.02?null:whiteResidual(white.rgb,gains);
    if(residual!==null&&residual>5)warnings.push('White patch retains a colour cast after grey balance; lighting or camera tone processing may differ.');
    return {gains,anchor:ANCHOR,residual,warnings,samples:samples.map(s=>({rgb:s.rgb,luma:s.luma,clipped:s.clipped,spread:s.spread}))};
  }
  function luts(gains){return gains.map(g=>Array.from({length:256},(_,v)=>encode(decode(v)*g)))}
  function region(a,b,width,height){
    const x0=clamp(Math.min(a.x,b.x),0,width-1),x1=clamp(Math.max(a.x,b.x)+1,0,width),y0=clamp(Math.min(a.y,b.y),0,height-1),y1=clamp(Math.max(a.y,b.y)+1,0,height);
    if(x1-x0<12||y1-y0<12)throw Error('Choose opposite corners around the complete leaf, with a small margin.');
    return{x0,x1,y0,y1};
  }
  function inRegion(r,x,y){return !r||(x>=r.x0&&x<r.x1&&y>=r.y0&&y<r.y1)}
  function gli(r,g,b){const s=2*g+r+b;return s>0?(2*g-r-b)/s:0}
  return {ANCHOR,decode,encode,sample,calibrate,luts,region,inRegion,gli};
});
