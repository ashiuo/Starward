// Seeded district planning. Coordinates are in 16-pixel map tiles.
export const districtSize = { width:72, height:50 };
export const streets = { vertical:[23,47], horizontal:[16,33], width:4 };
const families = {
  'Lower Port':['home','home','homePort','workshop'],
  'Market Quarter':['homeMarket','homeMarket','homePort','market'],
  'Port Works':['workshop','hangar','homePort'],
};
const styles = {
  home:'brick', homePort:'concrete', homeMarket:'sand',
  workshop:'concrete', market:'sand', hangar:'glass',
};
function rng(seed) {
  let state=seed>>>0;
  return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
}
export function generateDistrict(seed, landmarks) {
  const random=rng(seed), {width:w,height:h}=districtSize;
  const used=new Uint8Array(w*h), road=new Uint8Array(w*h);
  const inside=(x,y)=>x>=0&&y>=0&&x<w&&y<h;
  function mark(a,x,y,ww,hh) {
    for(let j=y;j<y+hh;j++)for(let i=x;i<x+ww;i++)if(inside(i,j))a[j*w+i]=1;
  }
  for(const x of streets.vertical)mark(road,x,0,streets.width,h);
  for(const y of streets.horizontal)mark(road,0,y,w,streets.width);
  used.set(road);
  for(const p of landmarks)mark(used,p.x-1,p.y-1,p.w+2,p.h+2);
  const buildings=[];
  for(const [left,right,zone] of [[1,22,'Lower Port'],[29,46,'Market Quarter'],[53,71,'Port Works']]) {
    for(const [top,bottom] of [[1,15],[21,32],[38,49]]) {
      for(let y=top+1;y+5<bottom;y+=7)for(let x=left+1;x+5<right;x+=7) {
        const bw=5,bh=5;
        let free=true;
        for(let j=y-1;j<y+bh+1;j++)for(let i=x-1;i<x+bw+1;i++)
          if(!inside(i,j)||used[j*w+i])free=false;
        if(!free)continue;
        const options=families[zone],interior=options[Math.floor(random()*options.length)];
        const id='lot-'+x+'-'+y;
        buildings.push({id,name:zone+' '+(buildings.length+1),x,y,w:bw,h:bh,
          style:styles[interior],interior,zone,seed:Math.floor(random()*4294967296)});
        mark(used,x-1,y-1,bw+2,bh+2);
      }
    }
  }
  // Cluster native growth in open soil, emphasizing the settlement's edges.
  const blocked=new Uint8Array(w*h),paths=new Uint8Array(w*h);
  for(const p of [...landmarks,...buildings])mark(blocked,p.x,p.y,p.w,p.h);
  // Connect the southern entrance of each building to the nearest street.
  // Search around footprints so paths never pass through buildings.
  for(const p of [...landmarks,...buildings]) {
    const sx=p.x+Math.floor(p.w/2),sy=p.y+p.h;
    if(!inside(sx,sy)||blocked[sy*w+sx])continue;
    const start=sy*w+sx,queue=[start],prev=new Int32Array(w*h).fill(-1);
    prev[start]=start;
    let found=-1;
    for(let head=0;head<queue.length;head++) {
      const cell=queue[head],x=cell%w,y=Math.floor(cell/w);
      if(road[cell]){found=cell;break;}
      for(const [nx,ny] of [[x,y+1],[x-1,y],[x+1,y],[x,y-1]]) {
        if(!inside(nx,ny))continue;
        const n=ny*w+nx;
        if(blocked[n]||prev[n]!==-1)continue;
        prev[n]=cell;queue.push(n);
      }
    }
    if(found!==-1)for(let cell=found;cell!==start;cell=prev[cell]) {
      if(!road[cell])paths[cell]=1;
    }
    if(found!==-1&&!road[start])paths[start]=1;
  }
  const plants=[], planted=new Uint8Array(w*h);
  for(let attempt=0;attempt<75;attempt++) {
    const cx=Math.floor(random()*w),cy=Math.floor(random()*h);
    const edge=cx<3||cx>w-5||cy<3||cy>h-5;
    if(!edge&&random()<0.65)continue;
    const species=['canopy','frond','pod'][Math.floor(random()*3)];
    for(let n=0;n<4;n++) {
      const x=cx+Math.floor(random()*5)-2,y=cy+Math.floor(random()*5)-2;
      if(!inside(x,y)||used[y*w+x]||paths[y*w+x]||planted[y*w+x])continue;
      planted[y*w+x]=1;
      plants.push({x,y,species});
    }
  }
  return {seed:seed>>>0,buildings,plants,paths:Array.from(paths)};
}
