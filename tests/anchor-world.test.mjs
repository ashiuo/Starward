import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateDistrict, districtSize, streets } from '../tools/anchor-world.mjs';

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
    const {buildings,plants,paths}=generateDistrict(seed,landmarks);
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
    for(const p of plants){
      assert.ok(p.x>=0&&p.y>=0&&p.x<width&&p.y<height);
      assert.ok(!blocked.has(p.y*width+p.x));
      assert.ok(!isRoad(p.x,p.y));
      assert.equal(paths[p.y*width+p.x],0);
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
