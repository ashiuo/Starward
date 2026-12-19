// Local solar time. The preview uses a four-minute day for easy inspection.
export function daylightAt(hour) {
  const h=((hour%24)+24)%24;
  if(h<5||h>=20)return 0;
  if(h<8)return (h-5)/3;
  if(h<17)return 1;
  return (20-h)/3;
}
export function morningLight(hour) {
  const h=((hour%24)+24)%24;
  return Math.max(0,Math.min((h-5)/2.5,(11-h)/3.5,1));
}

export const daylightScript = `
const daylightAt=${daylightAt.toString()};
const morningLight=${morningLight.toString()};
const lightCanvas=document.getElementById('lightCanvas');
const lightCtx=lightCanvas.getContext('2d');
const hourSlider=document.getElementById('hourSlider');
const clockLabel=document.getElementById('clockLabel');
const cycleButton=document.getElementById('cycleButton');
let solarHour=7.5,cycling=true,lastLight=performance.now();
function lightScene() {
 const morning=morningLight(solarHour);
 const darkness=(1-daylightAt(solarHour))*(1-morning*0.8);
 lightCtx.clearRect(0,0,1152,800);
 if(darkness>0){
  lightCtx.fillStyle='rgba(8,16,38,'+(darkness*0.72)+')';
  lightCtx.fillRect(0,0,1152,800);
  lightCtx.globalCompositeOperation='destination-out';
  for(const p of lampObjects){
   const x=p.x+12,y=p.y-2,r=34;
   const g=lightCtx.createRadialGradient(x,y,1,x,y,r);
   g.addColorStop(0,'rgba(0,0,0,'+(darkness*0.85)+')');
   g.addColorStop(1,'rgba(0,0,0,0)');
   lightCtx.fillStyle=g;lightCtx.fillRect(x-r,y-r,r*2,r*2);
  }
  lightCtx.globalCompositeOperation='source-over';
  for(const p of lampObjects){
   const x=p.x+12,y=p.y-2,r=25;
   const g=lightCtx.createRadialGradient(x,y,0,x,y,r);
   g.addColorStop(0,'rgba(255,193,100,'+(darkness*0.34)+')');
   g.addColorStop(1,'rgba(255,193,100,0)');
   lightCtx.fillStyle=g;lightCtx.fillRect(x-r,y-r,r*2,r*2);
  }
  lightCtx.fillStyle='rgba(255,202,122,'+(darkness*0.9)+')';
  for(const p of places){
   if(!p.properties.some(v=>v.name==='floors'&&v.value>0))continue;
   const {windows,sign,signY}=facadeLayout(p);
   for(const w of windows){
    if((p.id+w.floor+Math.floor(w.x/10))%5===0)continue;
    lightCtx.fillRect(w.x,w.y,5,4);
   }
   if(sign){
    lightCtx.fillStyle='rgba(255,202,122,'+(darkness*0.85)+')';
    lightCtx.font='bold 6px monospace';lightCtx.textAlign='center';lightCtx.textBaseline='middle';
    lightCtx.fillText(sign.toUpperCase(),p.x+p.width/2,signY+3,p.width-8);
   }
  }
 }
 if(morning>0){
  // Low sunlight from the upper left casts longer shadows across the streets.
  const length=22*morning;
  lightCtx.fillStyle='rgba(24,38,53,'+(0.22*morning)+')';
  for(const p of places){
   const floors=p.properties.find(v=>v.name==='floors')?.value||0;
   if(!floors)continue;
   const dx=length*floors/3,dy=dx*0.6,x=p.x,y=p.y+p.height;
   lightCtx.beginPath();lightCtx.moveTo(x,y-2);lightCtx.lineTo(x+p.width,y-2);
   lightCtx.lineTo(x+p.width+dx,y+dy);lightCtx.lineTo(x+dx,y+dy);lightCtx.closePath();lightCtx.fill();
  }
  const sun=lightCtx.createRadialGradient(0,0,20,0,0,1050);
  sun.addColorStop(0,'rgba(255,207,139,'+(0.20*morning)+')');
  sun.addColorStop(1,'rgba(255,207,139,0)');
  lightCtx.fillStyle=sun;lightCtx.fillRect(0,0,1152,800);
 }
 const hours=Math.floor(solarHour),minutes=Math.floor((solarHour-hours)*60);
 const phase=solarHour<5||solarHour>=20?'Night':solarHour<8?'Dawn':solarHour<17?'Day':'Dusk';
 clockLabel.textContent=String(hours).padStart(2,'0')+':'+String(minutes).padStart(2,'0')+' · '+phase;
 hourSlider.value=String(solarHour);
}
hourSlider.oninput=()=>{solarHour=Number(hourSlider.value)%24;cycling=false;cycleButton.textContent='Resume cycle';lightScene();};
cycleButton.onclick=()=>{cycling=!cycling;lastLight=performance.now();cycleButton.textContent=cycling?'Pause cycle':'Resume cycle';};
setInterval(()=>{
 const now=performance.now(),dt=Math.min((now-lastLight)/1000,1);lastLight=now;
 if(!cycling||document.hidden||document.getElementById('districtView').hidden)return;
 solarHour=(solarHour+dt*24/240)%24;lightScene();
},500);
lightScene();
`;
