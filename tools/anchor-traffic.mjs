// Sample a rounded route inside the district's street lanes.
export function trafficRoute(reverse=false) {
  const corners=reverse
    ? [[388,276],[388,572],[796,572],[796,276]]
    : [[412,300],[772,300],[772,548],[412,548]];
  const points=[];
  for(let i=0;i<corners.length;i++){
    const a=corners[(i+corners.length-1)%corners.length],b=corners[i],c=corners[(i+1)%corners.length];
    const toward=(p)=>{const d=Math.hypot(p[0]-b[0],p[1]-b[1]);return [b[0]+(p[0]-b[0])*15/d,b[1]+(p[1]-b[1])*15/d];};
    const start=toward(a),end=toward(c);
    points.push(start);
    for(let n=1;n<=10;n++){
      const t=n/10,u=1-t;
      points.push([u*u*start[0]+2*u*t*b[0]+t*t*end[0],u*u*start[1]+2*u*t*b[1]+t*t*end[1]]);
    }
  }
  points.push(points[0]);
  const distances=[0];
  for(let i=1;i<points.length;i++)
    distances.push(distances[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
  return {points,distances,length:distances.at(-1)};
}
export function trafficPosition(route,distance) {
  const d=((distance%route.length)+route.length)%route.length;
  let i=1;
  while(i<route.distances.length-1&&route.distances[i]<d)i++;
  const a=route.points[i-1],b=route.points[i],span=route.distances[i]-route.distances[i-1];
  const t=span?(d-route.distances[i-1])/span:0;
  return {x:a[0]+(b[0]-a[0])*t,y:a[1]+(b[1]-a[1])*t,angle:Math.atan2(b[1]-a[1],b[0]-a[0])};
}
export const trafficScript = `
const trafficRoute=${trafficRoute.toString()};
const trafficPosition=${trafficPosition.toString()};
const trafficCanvas=document.getElementById('trafficCanvas');
const trafficCtx=trafficCanvas.getContext('2d');
const trafficToggle=document.getElementById('trafficToggle');
trafficToggle.checked=!matchMedia('(prefers-reduced-motion: reduce)').matches;
const routes=[trafficRoute(),trafficRoute(true)];
const vehicles=Array.from({length:8},(_,i)=>({
 route:routes[i%2],distance:i*240,speed:30+(i%3)*5,
 color:['#829da3','#b39c79','#607e8d','#a4a9a0'][i%4],length:i%3===0?19:15
}));
function drawTraffic(){
 trafficCtx.clearRect(0,0,1152,800);
 for(const v of vehicles){
  const p=trafficPosition(v.route,v.distance),c=trafficCtx;
  c.save();c.translate(p.x,p.y);c.rotate(p.angle);
  c.fillStyle='rgba(24,37,44,0.45)';c.fillRect(-v.length/2-1,-5,v.length+3,12);
  c.fillStyle='rgba(106,212,207,0.45)';c.fillRect(-v.length/2-3,-3,3,2);c.fillRect(-v.length/2-3,2,3,2);
  c.fillStyle='#263741';c.beginPath();c.moveTo(-v.length/2,-5);c.lineTo(v.length/2-3,-5);
  c.lineTo(v.length/2,0);c.lineTo(v.length/2-3,5);c.lineTo(-v.length/2,5);c.closePath();c.fill();
  c.fillStyle=v.color;c.fillRect(-v.length/2+1,-4,v.length-5,8);
  c.fillStyle='#355866';c.fillRect(0,-3,4,6);
  c.fillStyle='#a8c3c4';c.fillRect(1,-3,2,2);
  c.fillStyle='#f0d6a3';c.fillRect(v.length/2-2,-3,1,2);c.fillRect(v.length/2-2,1,1,2);
  c.restore();
 }
}
let trafficLast=0,trafficFrameId=0;
function startTraffic(){
 if(!trafficFrameId&&trafficToggle.checked&&!document.hidden&&!document.getElementById('districtView').hidden)
  trafficFrameId=requestAnimationFrame(trafficFrame);
}
function trafficFrame(now){
 trafficFrameId=0;
 if(document.hidden||!trafficToggle.checked||document.getElementById('districtView').hidden){trafficLast=0;return;}
 if(trafficLast&&now-trafficLast<50){startTraffic();return;}
 const dt=trafficLast?Math.min((now-trafficLast)/1000,0.1):0;trafficLast=now;
 for(const v of vehicles)v.distance+=v.speed*dt;
 drawTraffic();startTraffic();
}
trafficToggle.onchange=()=>{trafficLast=0;startTraffic();};
document.addEventListener('visibilitychange',()=>{trafficLast=0;startTraffic();});
drawTraffic();startTraffic();
`;
