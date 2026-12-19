import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateDistrict, districtSize, streets, tileMeters, landUse, facadeLayout } from '../tools/anchor-world.mjs';
import { daylightAt, morningLight } from '../tools/anchor-daylight.mjs';
import { trafficRoute, trafficPosition, parkedPosition } from '../tools/anchor-traffic.mjs';

const map=JSON.parse(readFileSync(new URL('../public/anchor/anchor-district.json',import.meta.url),'utf8'));
const landmarks=map.layers.find(l=>l.name==='Story locations').objects
  .filter(p=>p.type==='story_location')
  .map(p=>({x:p.x/16,y:p.y/16,w:p.width/16,h:p.height/16}));
const {width,height}=districtSize;
const isRoad=(x,y)=>streets.vertical.some(v=>x>=v&&x<v+streets.width)
  ||streets.horizontal.some(v=>y>=v&&y<v+streets.width);

test('district generation is reproducible and seed-dependent',()=>{
  assert.deepEqual(generateDistrict(42,landmarks),generateDistrict(42,landmarks));
  assert.notDeepEqual(generateDistrict(42,landmarks),generateDistrict(43,landmarks));
});

test('buildings, vegetation and access paths stay clear across seeds',()=>{
  for(let seed=0;seed<20;seed++){
    const {buildings,plants,lamps,paths}=generateDistrict(seed,landmarks);
    const blocked=new Set();
    for(const p of [...landmarks,...buildings]){
      for(let y=p.y;y<p.y+p.h;y++)for(let x=p.x;x<p.x+p.w;x++){
        assert.ok(x>=0&&y>=0&&x<width&&y<height);
        const cell=y*width+x;
        assert.ok(!blocked.has(cell),'overlapping buildings');
        assert.equal(paths[cell],0,'path crosses building');
        blocked.add(cell);
      }
    }
    const plantCells=new Set();
    for(const p of plants)for(let y=p.y;y<p.y+p.size;y++)for(let x=p.x;x<p.x+p.size;x++){
      assert.ok(x>=0&&y>=0&&x<width&&y<height);
      const cell=y*width+x;
      assert.ok(!blocked.has(cell)&&!plantCells.has(cell)&&!isRoad(x,y));
      assert.equal(paths[cell],0);plantCells.add(cell);
    }
    for(const p of lamps){
      const cell=p.y*width+p.x;
      assert.ok(p.x>=0&&p.y>=0&&p.x<width&&p.y<height);
      assert.ok(!blocked.has(cell)&&!plantCells.has(cell)&&!paths[cell]&&!isRoad(p.x,p.y));
    }
    for(const p of buildings){
      assert.ok(landUse[p.use].includes(p.interior));
      if(p.use==='industrial'&&p.interior==='industrial')assert.equal(p.zone,'Port Works');
    }
    // Flood from street cells through the generated paths.
    const reached=new Set(),queue=[];
    for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(isRoad(x,y)){
      reached.add(y*width+x);queue.push([x,y]);
    }
    for(let i=0;i<queue.length;i++){
      const [x,y]=queue[i];
      for(const [nx,ny] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
        if(nx<0||ny<0||nx>=width||ny>=height)continue;
        const n=ny*width+nx;
        if(paths[n]&&!reached.has(n)){reached.add(n);queue.push([nx,ny]);}
      }
    }
    for(const p of [...landmarks,...buildings]){
      assert.ok(reached.has((p.y+p.h)*width+p.x+Math.floor(p.w/2)),'entrance disconnected');
    }
  }
});

test('local solar cycle has continuous dawn and dusk and wraps at midnight',()=>{
  assert.equal(tileMeters,2);
  assert.equal(daylightAt(0),0);
  assert.equal(daylightAt(6.5),0.5);
  assert.equal(daylightAt(12),1);
  assert.equal(daylightAt(18.5),0.5);
  assert.equal(daylightAt(24),daylightAt(0));
});

test('market quarter reserves shops and restaurants alongside residential and industry',()=>{
  const {buildings,lamps}=generateDistrict(42017,landmarks);
  assert.ok(lamps.length>0);
  for(const kind of ['shop','restaurant'])
    assert.ok(buildings.some(p=>p.interior===kind&&p.zone==='Market Quarter'));
  assert.ok(buildings.some(p=>p.use==='residential'));
  assert.ok(buildings.some(p=>p.use==='industrial'&&p.zone==='Port Works'));
});

test('facades place windows on every storey within building bounds',()=>{
  const locations=map.layers.find(l=>l.name==='Story locations').objects;
  const tall=locations.filter(p=>p.properties.find(v=>v.name==='floors')?.value>=2);
  assert.ok(tall.some(p=>p.properties.find(v=>v.name==='floors').value===3));
  for(const p of tall){
    const floors=p.properties.find(v=>v.name==='floors').value;
    const {windows}=facadeLayout(p);
    assert.equal(new Set(windows.map(w=>w.floor)).size,floors);
    for(const w of windows){
      assert.ok(w.x>=p.x&&w.x+5<=p.x+p.width);
      assert.ok(w.y>=p.y&&w.y+4<=p.y+p.height);
    }
  }
});

test('morning sunlight rises and fades, and hover traffic stays on streets',()=>{
  assert.equal(morningLight(5),0);
  assert.equal(morningLight(7.5),1);
  assert.equal(morningLight(11),0);
  for(let entry=0;entry<8;entry++)for(const crossing of [-1,0,1])for(const turn of [-1,1]){
    const route=trafficRoute(entry,crossing,turn);
    assert.ok(route.length>0);
    for(let d=1;d<route.length;d+=2){
      const p=trafficPosition(route,d);
      assert.ok(isRoad(Math.floor(p.x/16),Math.floor(p.y/16)));
      assert.ok(Number.isFinite(p.angle));
    }
    const start=trafficPosition(route,0),end=trafficPosition(route,route.length);
    assert.ok(start.x===0||start.x===1152||start.y===0||start.y===800);
    assert.ok(end.x===0||end.x===1152||end.y===0||end.y===800);
    const angleChange=Math.abs(Math.sin(end.angle-start.angle));
    assert.ok(crossing<0?angleChange<0.01:angleChange>0.99);
    const stop=route.length/2,center=trafficPosition(route,stop),bay=parkedPosition(route,stop,stop);
    assert.ok(Math.abs(Math.hypot(bay.x-center.x,bay.y-center.y)-10)<0.01);
  }
});
