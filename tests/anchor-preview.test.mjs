import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { districts } from '../tools/anchor-districts.mjs';

test('district grid has unique connected coordinates and exported maps',()=>{
  assert.equal(new Set(districts.map(d=>d.id)).size,9);
  assert.equal(new Set(districts.map(d=>d.x+','+d.y)).size,9);
  for(const d of districts){
    assert.ok(d.x>=0&&d.x<3&&d.y>=0&&d.y<3);
    const map=JSON.parse(readFileSync(new URL('../public/anchor/districts/'+d.id+'.json',import.meta.url),'utf8'));
    assert.equal(map.width,72);assert.equal(map.height,50);
    assert.ok(map.layers.find(l=>l.name==='Story locations').objects.length>0);
  }
});

test('preview navigation switches district data and respects boundaries',()=>{
  const html=readFileSync(new URL('../public/anchor/preview.html',import.meta.url),'utf8');
  const script=html.split('<script>')[1].split('</script>')[0];
  const elements=new Map(),arrows=[[0,-1],[-1,0],[1,0],[0,1]].map(([dx,dy])=>
    ({dataset:{dx:String(dx),dy:String(dy)},setAttribute(){}}));
  const gridButtons=[];
  const context=new Proxy({
    measureText:t=>({width:String(t).length*5}),
    createRadialGradient:()=>({addColorStop(){}}),
    createLinearGradient:()=>({addColorStop(){}}),
  },{get:(o,k)=>k in o?o[k]:()=>{},set:(o,k,v)=>(o[k]=v,true)});
  class Element {
    constructor(){this.dataset={};this.style={};this.hidden=false;this.children=[];
      this.classList={add(){},remove(){},contains(){return false;}};}
    getContext(){return context;}
    appendChild(el){this.children.push(el);if(el.dataset.district)gridButtons.push(el);}
    append(...els){els.forEach(el=>this.appendChild(el));}
    replaceChildren(){this.children=[];}
    setAttribute(){}
    addEventListener(){}
    focus(){}
    showModal(){this.open=true;}
    close(){this.open=false;}
  }
  const document={
    hidden:false,
    getElementById(id){if(!elements.has(id))elements.set(id,new Element());return elements.get(id);},
    createElement:()=>new Element(),
    querySelectorAll:s=>s==='[data-dx]'?arrows:s==='[data-district]'?gridButtons:[],
    addEventListener(){},
  };
  class Image {constructor(){this.complete=true;this.naturalWidth=16;}}
  const sandbox=vm.createContext({document,Image,performance:{now:()=>0},Math,
    window:{addEventListener(){}},matchMedia:()=>({matches:true}),
    localStorage:{getItem:()=>null,setItem(){}},
    requestAnimationFrame:()=>1,cancelAnimationFrame(){},setInterval:()=>1,clearInterval(){},setTimeout:()=>1,clearTimeout(){}});
  vm.runInContext(script,sandbox);
  const run=s=>vm.runInContext(s,sandbox);
  assert.equal(run('activeDistrict.id'),'center');
  run('moveDistrict(1,0)');
  assert.equal(run('activeDistrict.id'),'center');
  assert.ok(run('walkPoints.length')>0);
  run('for(let i=1;i<2000&&walkPoints.length;i++)walkTick(i*50)');
  assert.equal(run('activeDistrict.id'),'foundry');
  run('moveDistrict(1,0)');
  assert.equal(run('activeDistrict.id'),'foundry');
  run("switchDistrict('northfreight')");
  assert.equal(run('activeDistrict.id'),'northfreight');
  run("switchDistrict('canopy')");
  assert.equal(run('activeDistrict.id'),'canopy');
  assert.equal(run('places[0].name'),'GardenHomes');
  assert.equal(run("interiors.GardenHomes"),'homePort');
  run('openStory()');
  assert.ok(run('walkPoints.length')>0);
  run('for(let i=1;i<4000&&walkPoints.length;i++)walkTick(i*50)');
  assert.equal(run('activeDistrict.id'),'center');
  assert.equal(run("document.getElementById('storyDialog').open"),true);
  run('storyProgress(()=>storyEngine.advance())');
  assert.equal(run('storyEngine.scene().id'),'home_terminal');
});
