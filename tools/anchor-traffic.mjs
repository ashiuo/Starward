// Each trip enters at a street edge, travels straight or turns once, then exits.
export function trafficRoute(entry=0,crossing=-1,turn=1) {
  const vertical=[23*16,47*16],horizontal=[16*16,33*16];
  const entries=[];
  for(const y of horizontal){
    entries.push([0,y+44,1,0],[1152,y+20,-1,0]);
  }
  for(const x of vertical){
    entries.push([x+20,0,0,1],[x+44,800,0,-1]);
  }
  const [x,y,dx,dy]=entries[((entry%8)+8)%8];
  let corners=[[x,y]];
  if(crossing>=0){
    const ox=-dy*(turn<0?-1:1),oy=dx*(turn<0?-1:1);
    const target=(dx?vertical:horizontal)[crossing%2];
    const cx=dx?target+(oy>0?20:44):x;
    const cy=dy?target+(ox>0?44:20):y;
    corners.push([cx,cy],[ox>0?1152:ox<0?0:cx,oy>0?800:oy<0?0:cy]);
  }else corners.push([dx>0?1152:dx<0?0:x,dy>0?800:dy<0?0:y]);
  const points=[corners[0]];
  if(corners.length===3){
    const [a,b,c]=corners;
    const toward=p=>{const d=Math.hypot(p[0]-b[0],p[1]-b[1]);return [b[0]+(p[0]-b[0])*12/d,b[1]+(p[1]-b[1])*12/d];};
    const start=toward(a),end=toward(c);points.push(start);
    for(let i=1;i<=10;i++){
      const t=i/10,u=1-t;
      points.push([u*u*start[0]+2*u*t*b[0]+t*t*end[0],u*u*start[1]+2*u*t*b[1]+t*t*end[1]]);
    }
  }
  points.push(corners.at(-1));
  const distances=[0];
  for(let i=1;i<points.length;i++)
    distances.push(distances[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
  return {points,distances,length:distances.at(-1)};
}
export function trafficPosition(route,distance) {
  const d=Math.max(0,Math.min(route.length,distance));
  let i=1;
  while(i<route.distances.length-1&&route.distances[i]<d)i++;
  const a=route.points[i-1],b=route.points[i],span=route.distances[i]-route.distances[i-1];
  const t=span?(d-route.distances[i-1])/span:0;
  return {x:a[0]+(b[0]-a[0])*t,y:a[1]+(b[1]-a[1])*t,angle:Math.atan2(b[1]-a[1],b[0]-a[0])};
}
export function parkedPosition(route,distance,stop) {
  const p=trafficPosition(route,distance);
  const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
  const offset=10*smooth((distance-stop+24)/24)*smooth((stop+24-distance)/24);
  return {...p,x:p.x-Math.sin(p.angle)*offset,y:p.y+Math.cos(p.angle)*offset};
}
export const trafficScript = `
const trafficRoute=${trafficRoute.toString()};
const trafficPosition=${trafficPosition.toString()};
const parkedPosition=${parkedPosition.toString()};
const trafficCanvas=document.getElementById('trafficCanvas');
const trafficCtx=trafficCanvas.getContext('2d');
const trafficToggle=document.getElementById('trafficToggle');
trafficToggle.checked=!matchMedia('(prefers-reduced-motion: reduce)').matches;
let trafficSeed=93741;
function trafficRandom(){trafficSeed=(Math.imul(trafficSeed,1664525)+1013904223)>>>0;return trafficSeed/4294967296;}
const vehicles=[];
function vehiclePosition(v){
 return v.stop===null?trafficPosition(v.route,v.distance):parkedPosition(v.route,v.distance,v.stop);
}
function spawnVehicle(initial=false){
 const entry=Math.floor(trafficRandom()*8);
 const crossing=Math.floor(trafficRandom()*2);
 const route=trafficRoute(entry,crossing,trafficRandom()<0.5?-1:1);
 const start=trafficPosition(route,0);
 if(vehicles.some(v=>{const p=vehiclePosition(v);return Math.hypot(p.x-start.x,p.y-start.y)<35;}))return;
 let stop=null;
 if(trafficRandom()<0.28&&vehicles.filter(v=>v.stop!==null).length<3){
  // Park on a straight stretch, away from junctions and other parking spots.
  for(let attempt=0;attempt<5;attempt++){
   const d=55+trafficRandom()*Math.max(1,route.length-115);
   const p=trafficPosition(route,d),a=trafficPosition(route,d-28),b=trafficPosition(route,d+28);
   if(Math.abs(Math.sin(a.angle-p.angle))>0.1||Math.abs(Math.sin(b.angle-p.angle))>0.1)continue;
   const nearJunction=[23*16,47*16].some(x=>p.x>x-22&&p.x<x+86)&&
     [16*16,33*16].some(y=>p.y>y-22&&p.y<y+86);
   if(nearJunction)continue;
   const bay=parkedPosition(route,d,d);
   if(vehicles.some(v=>{if(v.stop===null)return false;const q=parkedPosition(v.route,v.stop,v.stop);
    return Math.hypot(q.x-bay.x,q.y-bay.y)<30;}))continue;
   stop=d;break;
  }
 }
 vehicles.push({route,distance:initial?trafficRandom()*route.length:0,stop,
  state:'moving',wait:0,speed:27+trafficRandom()*13,
  color:['#829da3','#b39c79','#607e8d','#a4a9a0'][Math.floor(trafficRandom()*4)],
  length:trafficRandom()<0.3?19:15});
 const v=vehicles.at(-1);
 if(v.stop!==null&&v.distance>=v.stop-30)v.distance=0;
}
function resetTraffic(){
 vehicles.length=0;trafficSeed=93741+activeDistrict.x*101+activeDistrict.y*1009;
 for(let i=0;i<8;i++)spawnVehicle(true);
 spawnClock=1;trafficLast=0;drawTraffic();startTraffic();
}
for(let i=0;i<8;i++)spawnVehicle(true);
function drawTraffic(){
 const c=trafficCtx;c.clearRect(0,0,1152,800);
 for(const v of vehicles){
  const p=vehiclePosition(v);
  if(v.state==='parked'){
   c.save();c.translate(p.x,p.y);c.rotate(p.angle);
   c.strokeStyle='#b7a77c';c.lineWidth=1;c.strokeRect(-v.length/2-3,-6,v.length+6,12);c.restore();
  }
  c.save();c.translate(p.x,p.y);c.rotate(p.angle);
  c.fillStyle='rgba(24,37,44,0.45)';c.fillRect(-v.length/2-1,-5,v.length+3,12);
  if(v.state!=='parked'){
   c.fillStyle='rgba(106,212,207,0.45)';c.fillRect(-v.length/2-3,-3,3,2);c.fillRect(-v.length/2-3,2,3,2);
  }
  c.fillStyle='#263741';c.beginPath();c.moveTo(-v.length/2,-5);c.lineTo(v.length/2-3,-5);
  c.lineTo(v.length/2,0);c.lineTo(v.length/2-3,5);c.lineTo(-v.length/2,5);c.closePath();c.fill();
  c.fillStyle=v.color;c.fillRect(-v.length/2+1,-4,v.length-5,8);
  c.fillStyle='#355866';c.fillRect(0,-3,4,6);
  c.fillStyle='#a8c3c4';c.fillRect(1,-3,2,2);
  c.fillStyle='#f0d6a3';c.fillRect(v.length/2-2,-3,1,2);c.fillRect(v.length/2-2,1,1,2);c.restore();
 }
}
function stepTraffic(dt){
 for(let i=vehicles.length-1;i>=0;i--){
  const v=vehicles[i];
  if(v.state==='parked'){
   v.wait-=dt;if(v.wait<=0){v.state='departing';}
   continue;
  }
  let speed=v.speed;
  const here=vehiclePosition(v),fx=Math.cos(here.angle),fy=Math.sin(here.angle);
  for(const other of vehicles){
   if(other===v)continue;
   const q=vehiclePosition(other),dx=q.x-here.x,dy=q.y-here.y;
   const ahead=dx*fx+dy*fy,side=Math.abs(dx*fy-dy*fx);
   if(ahead>0&&ahead<28&&side<8)
    speed=Math.min(speed,v.speed*Math.max(0,(ahead-10)/18));
  }
  if(v.stop!==null&&v.state==='moving'){
   const remaining=v.stop-v.distance;
   speed*=Math.min(1,Math.max(0.15,remaining/24));
   if(remaining<=speed*dt){v.distance=v.stop;v.state='parked';v.wait=30+trafficRandom()*35;continue;}
  }
  v.distance+=speed*dt;
  if(v.distance>=v.route.length)vehicles.splice(i,1);
 }
}
let trafficLast=0,trafficFrameId=0,spawnClock=1;
function startTraffic(){
 if(!trafficFrameId&&trafficToggle.checked&&!document.hidden&&!document.getElementById('districtView').hidden)
  trafficFrameId=requestAnimationFrame(trafficFrame);
}
function trafficFrame(now){
 trafficFrameId=0;
 if(document.hidden||!trafficToggle.checked||document.getElementById('districtView').hidden){trafficLast=0;return;}
 if(trafficLast&&now-trafficLast<50){startTraffic();return;}
 const dt=trafficLast?Math.min((now-trafficLast)/1000,0.1):0;trafficLast=now;
 stepTraffic(dt);spawnClock-=dt;
 if(spawnClock<=0){if(vehicles.length<10)spawnVehicle();spawnClock=1.5+trafficRandom()*2;}
 drawTraffic();startTraffic();
}
trafficToggle.onchange=()=>{trafficLast=0;startTraffic();};
document.addEventListener('visibilitychange',()=>{trafficLast=0;startTraffic();});
drawTraffic();startTraffic();
`;
