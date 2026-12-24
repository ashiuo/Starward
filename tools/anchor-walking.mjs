// World-space navigation for the standalone district preview.
export function walkingPath(start,goal,world,nearest=true) {
  const W=216,H=150,blocked=new Uint8Array(W*H);
  for(const d of world){
    const layers=d.map.layers.filter(l=>l.type==='objectgroup');
    for(const l of layers)for(const p of l.objects){
      const x0=d.x*72+Math.floor(p.x/16),y0=d.y*50+Math.floor(p.y/16);
      for(let y=y0;y<y0+Math.ceil(p.height/16);y++)for(let x=x0;x<x0+Math.ceil(p.width/16);x++)
        if(x>=0&&y>=0&&x<W&&y<H)blocked[y*W+x]=1;
    }
  }
  const cell=p=>[Math.max(0,Math.min(W-1,Math.floor(p.x/16))),Math.max(0,Math.min(H-1,Math.floor(p.y/16)))];
  const [sx,sy]=cell(start),[gx,gy]=cell(goal),first=sy*W+sx,last=gy*W+gx;
  // The destination may be a building. Walk to its closest free neighbor.
  let end=last;
  if(blocked[end]){
    if(!nearest)return [];
    let best=Infinity;
    for(let y=Math.max(0,gy-3);y<=Math.min(H-1,gy+3);y++)
      for(let x=Math.max(0,gx-3);x<=Math.min(W-1,gx+3);x++)
        if(!blocked[y*W+x]&&(x-gx)**2+(y-gy)**2<best){
          best=(x-gx)**2+(y-gy)**2;end=y*W+x;
        }
    if(best===Infinity)return [];
  }
  const prev=new Int32Array(W*H).fill(-1),queue=[first];prev[first]=first;
  for(let i=0;i<queue.length&&prev[end]===-1;i++){
    const n=queue[i],x=n%W,y=Math.floor(n/W);
    for(const [nx,ny] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
      if(nx<0||ny<0||nx>=W||ny>=H)continue;
      const q=ny*W+nx;if(blocked[q]||prev[q]!==-1)continue;
      prev[q]=n;queue.push(q);
    }
  }
  if(prev[end]===-1)return [];
  const cells=[];
  for(let n=end;n!==first;n=prev[n])cells.push([n%W,Math.floor(n/W)]);
  cells.reverse();
  const points=[];
  for(let i=0;i<cells.length;i++){
    const [x,y]=cells[i],next=cells[i+1],prior=i?cells[i-1]:[sx,sy];
    if(!next||next[0]-x!==x-prior[0]||next[1]-y!==y-prior[1])
      points.push({x:x*16+8,y:y*16+8});
  }
  if(!points.length)points.push({x:(end%W)*16+8,y:Math.floor(end/W)*16+8});
  return points;
}

export const walkingScript = `
const walkingPath=${walkingPath.toString()};
const viewportEl=document.getElementById('mapViewport');
const surface=document.getElementById('mapSurface');
const avatar=document.getElementById('mapPlayer');
const zoomText=document.getElementById('mapZoom');
const walkStatus=document.getElementById('walkStatus');
const walkKey='starward.anchor.walk.v1';
let playerPosition={x:7*16+8,y:10*16+8},zoom=1.15,walkPoints=[],walkArrival=null;
let walkFrame=0,walkLast=0,heading=0;
const heldDirections=new Map();
let keyboardWalking=false;
try{
 const p=JSON.parse(localStorage.getItem(walkKey)||'null');
 if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<3456&&p.y>=0&&p.y<2400){
  playerPosition=p;const d=world.find(b=>b.x===Math.floor(p.x/1152)&&b.y===Math.floor(p.y/800));
  if(d&&d.id!==activeDistrict.id)switchDistrict(d.id,true);
 }
}catch{}
function saveWalk(){
 try{localStorage.setItem(walkKey,JSON.stringify(playerPosition));}catch{}
}
function updateCamera(){
 const w=viewportEl.clientWidth||800,h=viewportEl.clientHeight||550;
 const x=playerPosition.x-activeDistrict.x*1152,y=playerPosition.y-activeDistrict.y*800;
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
 const tx=1152*zoom<w?(w-1152*zoom)/2:clamp(w/2-x*zoom,w-1152*zoom,0);
 const ty=800*zoom<h?(h-800*zoom)/2:clamp(h/2-y*zoom,h-800*zoom,0);
 surface.style.transform='translate('+tx+'px,'+ty+'px) scale('+zoom+')';
 avatar.style.left=x+'px';avatar.style.top=y+'px';avatar.style.transform='translate(-50%,-50%) rotate('+heading+'rad)';
 zoomText.textContent=Math.round(zoom*100)+'%';
}
function changeZoom(delta){zoom=Math.max(.55,Math.min(2.5,zoom+delta));updateCamera();}
document.getElementById('zoomIn').onclick=()=>changeZoom(.2);
document.getElementById('zoomOut').onclick=()=>changeZoom(-.2);
viewportEl.addEventListener('wheel',e=>{e.preventDefault();changeZoom(e.deltaY<0?.15:-.15);},{passive:false});
window.addEventListener('resize',updateCamera);
function stopWalking(){
 walkPoints=[];walkArrival=null;walkLast=0;
 heldDirections.clear();keyboardWalking=false;
 if(walkFrame)cancelAnimationFrame(walkFrame);walkFrame=0;saveWalk();
}
function walkTo(goal,onArrival=null,fromKeyboard=false){
 if(!fromKeyboard){heldDirections.clear();keyboardWalking=false;}
 const path=walkingPath(playerPosition,goal,world,!fromKeyboard);
 if(!path.length){
  if(fromKeyboard)stopWalking();
  walkStatus.textContent='No clear path to that destination.';return false;
 }
 walkPoints=path;walkArrival=onArrival;walkLast=0;
 walkStatus.textContent='Walking to destination';
 if(!walkFrame)walkFrame=requestAnimationFrame(walkTick);
 return true;
}
function walkTick(now){
 walkFrame=0;
 if(document.hidden||document.getElementById('districtView').hidden||document.getElementById('storyDialog').open){
  walkLast=0;return;
 }
 const dt=walkLast?Math.min((now-walkLast)/1000,.05):0;walkLast=now;
 let budget=65*dt;
 while(walkPoints.length){
  const p=walkPoints[0],dx=p.x-playerPosition.x,dy=p.y-playerPosition.y,d=Math.hypot(dx,dy);
  if(d>0)heading=Math.atan2(dy,dx);
  if(d<=budget){playerPosition={...p};walkPoints.shift();budget-=d;}
  else {playerPosition.x+=dx/d*budget;playerPosition.y+=dy/d*budget;break;}
 }
 const block=world.find(d=>d.x===Math.floor(playerPosition.x/1152)&&d.y===Math.floor(playerPosition.y/800));
 if(block&&block.id!==activeDistrict.id)switchDistrict(block.id,true);
 updateCamera();
 if(walkPoints.length)walkFrame=requestAnimationFrame(walkTick);
 else {
  walkLast=0;saveWalk();walkStatus.textContent='Player arrived';updateStoryHud();
  const done=walkArrival;walkArrival=null;if(done)done();
 }
}
function locationGoal(p){
 return {x:activeDistrict.x*1152+p.x+p.width/2,y:activeDistrict.y*800+p.y+p.height+8};
}
function walkToLocation(p,onArrival=null){return walkTo(locationGoal(p),onArrival);}
function walkToMapPoint(x,y){return walkTo({x:activeDistrict.x*1152+x,y:activeDistrict.y*800+y});}
function walkToBlock(id){
 const d=world.find(b=>b.id===id);if(!d||d.id===activeDistrict.id)return;
 walkTo({x:d.x*1152+23*16+40,y:d.y*800+16*16+40});
}
function storyGoal(target){
 const d=world.find(b=>b.id===target[0]);if(!d)return null;
 const p=d.map.layers.find(l=>l.name==='Story locations').objects.find(p=>p.name===target[1]);
 return p?{x:d.x*1152+p.x+p.width/2,y:d.y*800+p.y+p.height+8}:null;
}
function isAtStoryTarget(target){
 const p=storyGoal(target);return !!p&&Math.hypot(p.x-playerPosition.x,p.y-playerPosition.y)<42;
}
function walkToStory(target,done){const goal=storyGoal(target);if(goal)walkTo(goal,done);}
function placePlayerInDistrict(d){
 playerPosition={x:d.x*1152+23*16+40,y:d.y*800+16*16+40};
 stopWalking();updateCamera();
}
function keyboardStep(){
 if(!heldDirections.size){keyboardWalking=false;return;}
 const dir=[...heldDirections.values()].at(-1);
 const goal={x:playerPosition.x+dir[0]*24,y:playerPosition.y+dir[1]*24};
 if(goal.x<0||goal.y<0||goal.x>=3456||goal.y>=2400){stopWalking();return;}
 keyboardWalking=true;
 walkTo(goal,keyboardStep,true);
}
window.addEventListener('keydown',e=>{
 if(document.getElementById('districtView').hidden||document.getElementById('storyDialog').open||
  document.getElementById('terminalDialog').open||e.target?.matches?.('input,textarea,select'))return;
 const directions={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],
  w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]};
 const key=e.key.length===1?e.key.toLowerCase():e.key,dir=directions[key];if(!dir)return;
 if(e.altKey)return;
 e.preventDefault();
 heldDirections.set(key,dir);
 if(!keyboardWalking)keyboardStep();
});
window.addEventListener('keyup',e=>{
 heldDirections.delete(e.key.length===1?e.key.toLowerCase():e.key);
 if(keyboardWalking&&!heldDirections.size)stopWalking();
});
window.addEventListener('blur',()=>{if(keyboardWalking)stopWalking();});
const enterHomeOriginal=enterHome.onclick;
enterHome.onclick=()=>{
 const p=places.find(p=>p.id===selectedId);
 if(!p)return;
 const goal=locationGoal(p);
 if(Math.hypot(goal.x-playerPosition.x,goal.y-playerPosition.y)<42){stopWalking();enterHomeOriginal();}
 else walkToLocation(p,()=>enterHomeOriginal());
};
updateCamera();
`;
