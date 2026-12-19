// Embedded in the standalone district preview.
export const interiorScript = `
const homeLayout = {
  width:240, height:160,
  obstacles:[[15,22,16,28],[40,24,42,14],[16,63,25,12],[151,22,42,33],[204,110,26,12],[195,65,12,12]],
  objects:[
    {x:15,y:22,w:16,h:28,text:'A narrow bed, patched with fabric from the port.'},
    {x:40,y:24,w:42,h:14,text:'A workbench covered in salvaged parts.'},
    {x:16,y:63,w:25,h:12,text:'A few crates hold everything you own.'},
    {x:151,y:22,w:42,h:33,text:'A small table where Elenar used to share meals with you.'}
  ]
};
const enterHome=document.getElementById('enterHome');
const roomView=document.getElementById('roomView');
const roomCanvas=document.getElementById('roomCanvas');
const roomCtx=roomCanvas.getContext('2d');
const homeImage=new Image();
let selectedHome='home';
let inHome=false, player={x:120,y:138}, keys=new Set(), last=0, target=null, frame=0;
function canWalk(x,y){
 if(x<12||x>228||y<17||y>146)return false;
 if(selectedHome==='homePort'&&x>106&&x<142&&y>75&&y<103)return false;
 if(selectedHome==='homeMarket'&&x>96&&x<140&&y>62&&y<101)return false;
 return !homeLayout.obstacles.some(([a,b,w,h])=>x+3>a&&x-3<a+w&&y+3>b&&y-3<b+h);
}
function paint(){
 if(!homeImage.complete||!homeImage.naturalWidth)return;
 roomCtx.clearRect(0,0,240,160);roomCtx.drawImage(homeImage,0,0);
 const x=Math.round(player.x),y=Math.round(player.y);
 roomCtx.fillStyle='#18252c';roomCtx.fillRect(x-4,y-5,8,9);
 roomCtx.fillStyle='#d6aa62';roomCtx.fillRect(x-3,y-4,6,6);
 roomCtx.fillStyle='#59c7bc';roomCtx.fillRect(x-2,y-6,4,3);
 roomCtx.fillStyle='#526773';roomCtx.fillRect(x-3,y+2,2,3);roomCtx.fillRect(x+1,y+2,2,3);
}
function tick(t){
 if(!inHome)return;
 const dt=last?Math.min((t-last)/1000,0.05):0;last=t;
 let dx=(keys.has('ArrowRight')||keys.has('d')?1:0)-(keys.has('ArrowLeft')||keys.has('a')?1:0);
 let dy=(keys.has('ArrowDown')||keys.has('s')?1:0)-(keys.has('ArrowUp')||keys.has('w')?1:0);
 if(dx||dy)target=null;
 else if(target){const tx=target.x-player.x,ty=target.y-player.y,d=Math.hypot(tx,ty);
  if(d<1.5)target=null;else {dx=tx/d;dy=ty/d;}}
 const n=Math.hypot(dx,dy)||1,step=48*dt;
 if(canWalk(player.x+dx/n*step,player.y))player.x+=dx/n*step;
 if(canWalk(player.x,player.y+dy/n*step))player.y+=dy/n*step;
 paint();frame=requestAnimationFrame(tick);
}
enterHome.onclick=()=>{
 inHome=true;player={x:120,y:138};target=null;keys.clear();last=0;
 homeImage.src=art[selectedHome];document.getElementById('roomInfo').textContent='Select an object to inspect it.';
 roomView.hidden=false;document.getElementById('districtView').hidden=true;
 roomCanvas.focus();frame=requestAnimationFrame(tick);
};
function leaveHome(){
 inHome=false;cancelAnimationFrame(frame);keys.clear();roomView.hidden=true;
 document.getElementById('districtView').hidden=false;enterHome.focus();
 startTraffic();
}
document.getElementById('leaveHome').onclick=leaveHome;
window.addEventListener('keydown',e=>{
 if(!inHome)return;
 if(document.getElementById('terminalDialog').open)return;
 if(e.key==='Escape'){e.preventDefault();leaveHome();return;}
 const k=e.key.length===1?e.key.toLowerCase():e.key;
 if(k==='e'&&Math.hypot(player.x-201,player.y-71)<18){e.preventDefault();openTerminal();return;}
 if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','w','a','s','d'].includes(k)){e.preventDefault();keys.add(k);}
});
window.addEventListener('keyup',e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key));
window.addEventListener('blur',()=>keys.clear());
roomCanvas.onclick=e=>{
 const r=roomCanvas.getBoundingClientRect(),x=(e.clientX-r.left)*240/r.width,y=(e.clientY-r.top)*160/r.height;
 if(x>=192&&x<=210&&y>=62&&y<=80){target=null;openTerminal();return;}
 const item=homeLayout.objects.find(o=>x>=o.x&&x<=o.x+o.w&&y>=o.y&&y<=o.y+o.h);
 if(selectedHome==='homePort'&&x>=109&&x<=139&&y>=78&&y<=100){
  document.getElementById('roomInfo').textContent='A compact sleeping mat for a worker on night shifts.';target=null;return;
 }
 if(selectedHome==='homeMarket'&&x>=98&&x<=137&&y>=65&&y<=97){
  document.getElementById('roomInfo').textContent='A family table with a few pieces of fruit from the market.';target=null;return;
 }
 if(item){document.getElementById('roomInfo').textContent=item.text;target=null;}
 else if(canWalk(x,y))target={x,y};
};
homeImage.onload=paint;
`;
