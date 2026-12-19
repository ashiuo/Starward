// Seeded district planning. Coordinates are in 16-pixel map tiles.
export const districtSize = { width:72, height:50 };
export const tileMeters = 2;
export const landUse = {
  residential:['home','homePort','homeMarket'],
  commercial:['shop','restaurant'],
  industrial:['workshop','industrial'],
};
export const streets = { vertical:[23,47], horizontal:[16,33], width:4 };
// Pixel positions shared by the facade renderer and the night lighting.
export function facadeLayout(p) {
  const floors=p.properties.find(v=>v.name==='floors')?.value||1;
  const sign=p.properties.find(v=>v.name==='sign')?.value||'';
  const top=p.y+18,step=Math.max(8,Math.floor((p.height-22)/floors));
  const windows=[];
  for(let floor=0;floor<floors;floor++){
    const y=top+floor*step+(floor===floors-1&&sign?9:3);
    for(let x=p.x+5;x+5<p.x+p.width-3;x+=10)
      if(y+4<p.y+p.height-2)windows.push({x,y,floor});
  }
  return {windows,sign,signY:top+(floors-1)*step+1};
}
const families = {
  'Lower Port':['home','home','homePort','shop','workshop'],
  'Market Quarter':['homeMarket','homePort','shop','restaurant'],
  'Port Works':['workshop','industrial','industrial'],
};
const styles = {
  home:'brick', homePort:'concrete', homeMarket:'sand',
  workshop:'concrete', shop:'sand', restaurant:'brick', industrial:'glass',
};
function rng(seed) {
  let state=seed>>>0;
  return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
}
export function generateDistrict(seed, landmarks, profile={}) {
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
  function available(x,y,bw,bh) {
    for(let j=y-1;j<y+bh+1;j++)for(let i=x-1;i<x+bw+1;i++)
      if(!inside(i,j)||used[j*w+i])return false;
    return true;
  }
  function addBuilding(x,y,bw,bh,interior,zone) {
    const id='lot-'+x+'-'+y;
    const featured=interior==='shop'||interior==='restaurant'||zone==='Port Works';
    let label=interior==='shop'?'Portside Supply':interior==='restaurant'?'Lantern Kitchen':
      interior==='industrial'?'East Dock Storage':zone==='Port Works'?'Dock Repair':zone+' '+(buildings.length+1);
    if(profile.id&&profile.id!=='center')label=profile.name+' '+(buildings.length+1);
    buildings.push({id,name:label,x,y,w:bw,h:bh,featured,
      style:styles[interior],interior,zone,
      use:Object.keys(landUse).find(k=>landUse[k].includes(interior)),seed:Math.floor(random()*4294967296)});
    mark(used,x-1,y-1,bw+2,bh+2);
  }
  // Reserve street-facing commercial lots in the market quarter.
  for(const [x,y,interior] of (profile.id&&profile.id!=='center'?[]:[[41,4,'shop'],[41,39,'restaurant']]))
    if(available(x,y,4,5))addBuilding(x,y,4,5,interior,'Market Quarter');
  for(const [left,right,zone] of [[1,22,'Lower Port'],[29,46,'Market Quarter'],[53,71,'Port Works']]) {
    for(const [top,bottom] of [[1,15],[21,32],[38,49]]) {
      for(let y=top+1;y+5<bottom;y+=7)for(let x=left+1;x+5<right;x+=7) {
        const bw=5,bh=5;
        if(!available(x,y,bw,bh))continue;
        if(profile.density&&profile.density<1&&random()>profile.density)continue;
        const options=families[zone];
        let interior=options[Math.floor(random()*options.length)];
        const doorX=x+Math.floor(bw/2),doorY=y+bh;
        const streetDistance=Math.min(
          ...streets.vertical.map(v=>Math.max(v-doorX,0,doorX-(v+streets.width-1))),
          ...streets.horizontal.map(v=>Math.max(v-doorY,0,doorY-(v+streets.width-1))),
        );
        // Shops and restaurants need visible street access. Large industry
        // stays in Port Works, while workshops may occupy smaller mixed lots.
        if(['shop','restaurant'].includes(interior)&&streetDistance>5)
          interior=zone==='Market Quarter'?'homeMarket':'homePort';
        if(interior==='industrial'&&streetDistance>8)interior='workshop';
        addBuilding(x,y,bw,bh,interior,zone);
      }
    }
  }
  // Smaller homes fill leftover residential lots without blocking access.
  let infill=0;
  for(let y=2;y<h-5&&infill<7;y++)for(let x=2;x<20&&infill<7;x++){
    if(!available(x,y,3,4))continue;
    const doorX=x+1,doorY=y+4;
    const distance=Math.min(...streets.vertical.map(v=>Math.max(v-doorX,0,doorX-v-3)),
      ...streets.horizontal.map(v=>Math.max(v-doorY,0,doorY-v-3)));
    if(distance>6)continue;
    addBuilding(x,y,3,4,random()<0.5?'home':'homePort','Lower Port');
    infill++;x+=3;
  }
  for(let y=2;y<h-4&&infill<11;y++)for(let x=2;x<20&&infill<11;x++){
    if(!available(x,y,3,3))continue;
    const doorX=x+1,doorY=y+3;
    const distance=Math.min(...streets.vertical.map(v=>Math.max(v-doorX,0,doorX-v-3)),
      ...streets.horizontal.map(v=>Math.max(v-doorY,0,doorY-v-3)));
    if(distance>6)continue;
    addBuilding(x,y,3,3,'home','Lower Port');infill++;x+=3;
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
  // Mature native trees occupy several tiles, with clear space around roots.
  for(let attempt=0;attempt<240*(profile.greenery??1);attempt++){
    const size=random()<0.35?3:2;
    const x=attempt<100?Math.floor(random()*(22-size)):Math.floor(random()*(w-size));
    const y=Math.floor(random()*(h-size));
    let free=true;
    for(let j=y;j<y+size;j++)for(let i=x;i<x+size;i++)
      if(used[j*w+i]||paths[j*w+i]||planted[j*w+i])free=false;
    if(!free)continue;
    for(let j=y;j<y+size;j++)for(let i=x;i<x+size;i++)planted[j*w+i]=1;
    plants.push({x,y,species:'canopy',size});
  }
  for(let attempt=0;attempt<75;attempt++) {
    const cx=Math.floor(random()*w),cy=Math.floor(random()*h);
    const edge=cx<3||cx>w-5||cy<3||cy>h-5;
    if(!edge&&random()<0.65)continue;
    const species=['canopy','frond','pod'][Math.floor(random()*3)];
    for(let n=0;n<4;n++) {
      const x=cx+Math.floor(random()*5)-2,y=cy+Math.floor(random()*5)-2;
      if(!inside(x,y)||used[y*w+x]||paths[y*w+x]||planted[y*w+x])continue;
      planted[y*w+x]=1;
      plants.push({x,y,species,size:1});
    }
  }
  const lamps=[];
  function lamp(x,y) {
    if(!inside(x,y))return;
    const n=y*w+x;
    if(used[n]||paths[n]||planted[n])return;
    lamps.push({x,y});used[n]=1;
  }
  for(const x of streets.vertical)for(let y=3;y<h;y+=6){
    lamp(x-1,y);lamp(x+streets.width,y);
  }
  for(const y of streets.horizontal)for(let x=3;x<w;x+=6){
    lamp(x,y-1);lamp(x,y+streets.width);
  }
  return {seed:seed>>>0,buildings,plants,lamps,paths:Array.from(paths)};
}
