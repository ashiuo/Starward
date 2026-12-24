import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeAnchorArt } from './anchor-art.mjs';
import { interiorScript } from './anchor-interiors.mjs';
import { terminalScript } from './anchor-terminals.mjs';
import { generateDistrict, tileMeters, facadeLayout } from './anchor-world.mjs';
import { daylightScript } from './anchor-daylight.mjs';
import { drawStreetDetails, drawFacadeDetails } from './anchor-streets.mjs';
import { trafficScript } from './anchor-traffic.mjs';
import { districts } from './anchor-districts.mjs';
import { makeStoryScript } from './anchor-story-ui.mjs';
import { walkingScript } from './anchor-walking.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public', 'anchor');
mkdirSync(out, { recursive: true });
const W = 72, H = 50, TILE = 16, COLS = 37;
const atlas = readFileSync(join(out, 'kenney-city.png'));
const chapterData=JSON.parse(readFileSync(join(root,'src','story','chapter01.json'),'utf8'));
const requestedSeed = process.argv[2] === undefined ? 42017 : Number(process.argv[2]);
if (!Number.isSafeInteger(requestedSeed) || requestedSeed < 0 || requestedSeed > 4294967295)
  throw new Error('Seed must be an unsigned 32-bit integer.');
function buildDistrict(requestedSeed, profile) {
const layers = Object.fromEntries(['Ground', 'Streets', 'Buildings', 'Details'].map(n => [n, Array(W * H).fill(0)]));
const occupied = Array(W * H).fill(false);
const put = (layer, x, y, tile) => {
  if (x >= 0 && y >= 0 && x < W && y < H) layers[layer][y * W + x] = tile + 1;
};
const rect = (layer, x, y, w, h, tile) => {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(layer, x + i, y + j, tile);
};
const reserve = (x, y, w, h) => {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) occupied[j * W + i] = true;
};
const clear = (x, y, w, h) => {
  if (x < 0 || y < 0 || x + w > W || y + h > H) return false;
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (occupied[j * W + i]) return false;
  return true;
};
let seed = requestedSeed;
const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };

// The packed Kenney sheet has 37 columns of 16-pixel tiles.
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const industrial = x >= 51;
  put('Ground', x, y, industrial ? 890 + ((x + y) % 2) : 703 + ((x + y) % 3));
}
for (const x of [23, 47]) {
  rect('Ground', x - 1, 0, 6, H, 703);
  rect('Streets', x, 0, 4, H, 714);
  for (let y = 0; y < H; y++) if (y % 2 === 0) put('Streets', x + 1, y, 713);
  reserve(x - 1, 0, 6, H);
}
for (const y of [16, 33]) {
  rect('Ground', 0, y - 1, W, 6, 703);
  rect('Streets', 0, y, W, 4, 714);
  for (let x = 0; x < W; x++) if (x % 2 === 0) put('Streets', x, y + 1, 712);
  for (const x of [23, 47]) rect('Streets', x, y, 4, 4, 714);
  reserve(0, y - 1, W, 6);
}

// Composite facades from the roof, wall and foundation strips in the sheet.
const styles = {
  brick: { roof: 0, wall: 0 },
  concrete: { roof: 8, wall: 4 },
  sand: { roof: 24, wall: 8 },
  glass: { roof: 8, wall: 12 },
};
function building(x, y, w, h, style, shop = false) {
  const { roof, wall } = styles[style];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const edge = i === 0 ? 0 : i === w - 1 ? 3 : i % 2 ? 1 : 2;
    const tile = j < 2 ? j * COLS + roof + edge :
      j === h - 1 ? 12 * COLS + wall + edge :
      (5 + (j % 3)) * COLS + wall + edge;
    put('Buildings', x + i, y + j, tile);
  }
  put('Details', x + Math.floor(w / 2), y + h - 1, 580);
  if (shop) for (let i = 1; i < w - 1; i++) put('Details', x + i, y + 2, i % 2 ? 209 : 210);
  reserve(x - 1, y - 1, w + 2, h + 2);
}
const places = profile.places ?? [
  { id: 'PlayerHome', name: 'Home Alley', x: 3, y: 4, w: 8, h: 6, style: 'brick',
    story: 'A cramped room above the lower streets. This is where your story begins.' },
  { id: 'ElenarWorkshop', name: "Elenar's Workshop", x: 3, y: 22, w: 10, h: 7, style: 'concrete',
    story: 'Elenar raised you here, teaching you to repair engines and build a ship of your own.' },
  { id: 'Market', name: 'Street Market', x: 30, y: 4, w: 9, h: 6, style: 'sand', shop: true,
    story: 'Vendors trade spare parts, meals and news from beyond Anchor.' },
  { id: 'ScrapYard', name: 'Scrap Yard', x: 30, y: 23, w: 10, h: 7, style: 'brick',
    story: 'Salvaged panels and forgotten machinery wait to be given a second life.' },
  { id: 'Spaceport', name: 'Spaceport Terminal', x: 54, y: 4, w: 12, h: 7, style: 'glass',
    story: 'You ran errands and helped repair visiting ships at this terminal.' },
  { id: 'LaunchPad', name: 'Launch Pad', x: 55, y: 22, w: 12, h: 9, style: null,
    story: 'Your homemade ship is ready. Elenar is waiting for you to say goodbye.' },
  { id: 'PortApartment', name: 'Port Apartment', x: 15, y: 4, w: 6, h: 6, style: 'concrete',
    story: 'A small apartment rented by port workers.' },
  { id: 'MarketFlat', name: 'Market Flat', x: 31, y: 39, w: 8, h: 6, style: 'sand',
    story: 'A family apartment above the busy market streets.' },
];
for (const p of places) {
  if (p.style) building(p.x, p.y, p.w, p.h, p.style, p.shop);
  else {
    rect('Ground', p.x, p.y, p.w, p.h, 714);
    for (let i = 0; i < p.w; i++) {
      put('Details', p.x + i, p.y, 644 + i % 5);
      put('Details', p.x + i, p.y + p.h - 1, 644 + i % 5);
    }
    put('Details', p.x + 5, p.y + 4, 715);
    reserve(p.x - 1, p.y - 1, p.w + 2, p.h + 2);
  }
}
// Salvage crates beside the central district's yard.
if(profile.id==='center')for (let i = 0; i < 7; i++) put('Details', 31 + i, 30, [569, 570, 573][i % 3]);
const district = generateDistrict(requestedSeed, places, profile);
for (let y=0;y<H;y++) for(let x=0;x<W;x++)
  if(district.paths[y*W+x]) put('Ground',x,y,709);
for (const p of district.buildings) building(p.x,p.y,p.w,p.h,p.style,['shop','restaurant'].includes(p.interior));
for (let i = 0; i < 260; i++) {
  const x = Math.floor(random() * W), y = Math.floor(random() * H);
  if (clear(x, y, 1, 1) && !district.paths[y*W+x] && !layers.Buildings[y * W + x] && !layers.Streets[y * W + x]) {
    const props = [401, 402, 403, 500, 501, 569, 570, 573, 643, 675, 676, 677];
    put('Details', x, y, props[Math.floor(random() * props.length)]);
  }
}
const landmarkFacades = {
  PlayerHome:[3,''], ElenarWorkshop:[2,'Elenar Workshop'], Market:[2,'Port Market'],
  ScrapYard:[0,''], Spaceport:[3,'Anchor Terminal'], LaunchPad:[0,''],
  PortApartment:[2,''], MarketFlat:[3,''],
};
const landmarkInteriors={PlayerHome:'home',PortApartment:'homePort',MarketFlat:'homeMarket',
  ElenarWorkshop:'workshop',Market:'market',ScrapYard:'workshop',Spaceport:'hangar',LaunchPad:'hangar'};
const objects = [...places, ...district.buildings].map((p, i) => {
  const [floors,sign]=p.floors!==undefined?[p.floors,p.sign]:landmarkFacades[p.id]??[
    p.use==='industrial'?2:p.use==='residential'?2+(p.seed%2):2,
    p.featured?p.name:'',
  ];
  return {
  id: i + 1, name: p.id, type: i < places.length ? 'story_location' : 'generated_location', x: p.x * TILE, y: p.y * TILE,
  width: p.w * TILE, height: p.h * TILE, rotation: 0, visible: true,
  properties: [{ name: 'label', type: 'string', value: p.name },
    { name: 'story', type: 'string', value: p.story ?? ('A '+p.zone+' building.') },
    {name:'floors',type:'int',value:floors},{name:'sign',type:'string',value:sign},
    {name:'featured',type:'bool',value:!!p.featured},
    ...((p.interior??landmarkInteriors[p.id]) ? [{name:'interior',type:'string',value:p.interior??landmarkInteriors[p.id]}] : [])],
  };
});
const vegetation = district.plants.map((p,i)=>({
  id:objects.length+i+1,name:p.species,type:'native_plant',x:p.x*TILE,y:p.y*TILE,
  width:TILE*p.size,height:TILE*p.size,rotation:0,visible:true,
  properties:[{name:'species',type:'string',value:p.species}],
}));
const lamps = district.lamps.map((p,i)=>({
  id:objects.length+vegetation.length+i+1,name:'Street lamp',type:'street_lamp',
  x:p.x*TILE,y:p.y*TILE,width:TILE,height:TILE,rotation:0,visible:true,
}));
const map = {
  type: 'map', version: '1.10', tiledversion: '1.10.2', orientation: 'orthogonal', renderorder: 'right-down',
  width: W, height: H, tilewidth: TILE, tileheight: TILE, infinite: false, nextlayerid: 8, nextobjectid: objects.length + vegetation.length + lamps.length + 1,
  properties:[{name:'seed',type:'string',value:String(requestedSeed)},{name:'tileMeters',type:'int',value:tileMeters}],
  tilesets: [{ firstgid: 1, name: 'Kenney Modern City', tilewidth: TILE, tileheight: TILE,
    tilecount: 1036, columns: COLS, image: 'kenney-city.png', imagewidth: 592, imageheight: 448 }],
  layers: [
    ...Object.entries(layers).map(([name, data], i) => ({
      id: i + 1, name, type: 'tilelayer', width: W, height: H, x: 0, y: 0, opacity: 1, visible: true, data,
    })),
    { id: 5, name: 'Story locations', type: 'objectgroup', x: 0, y: 0, opacity: 1, visible: true, objects },
    { id: 6, name: 'Native growth', type: 'objectgroup', x: 0, y: 0, opacity: 1, visible: true, objects: vegetation },
    { id: 7, name: 'Street lighting', type: 'objectgroup', x: 0, y: 0, opacity: 1, visible: true, objects: lamps },
  ],
};
return map;
}
const world=districts.map((profile,i)=>({
  id:profile.id,name:profile.name,x:profile.x,y:profile.y,
  map:buildDistrict(profile.id==='center'?requestedSeed:(requestedSeed+Math.imul(i+1,7919))>>>0,profile),
}));
const map=world.find(p=>p.id==='center').map;
writeFileSync(join(out, 'anchor-district.json'), JSON.stringify(map));
mkdirSync(join(out,'districts'),{recursive:true});
for(const block of world)writeFileSync(join(out,'districts',block.id+'.json'),JSON.stringify(block.map));

// A self-contained preview opens locally without a server or a Tiled installation.
const art = makeAnchorArt();
mkdirSync(join(out, 'art'), { recursive: true });
for (const [name, svg] of Object.entries(art)) writeFileSync(join(out, 'art', name + '.svg'), svg);
const artData = Object.fromEntries(Object.entries(art).map(([name, svg]) =>
  [name, 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64')]));
const preview = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>STARWARD · Anchor district</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#091424;color:#e4efff;font:15px system-ui,sans-serif}
[hidden]{display:none!important}
header{padding:14px 20px;border-bottom:1px solid #29405b}h1{font-size:20px;margin:0}header p{color:#a9bfd7;margin:4px 0}
main{display:grid;grid-template-columns:minmax(0,1fr) 240px;gap:14px;padding:14px}
.map{position:relative;overflow:hidden;border:1px solid #29405b;background:#101b2a;height:clamp(320px,65vh,800px);min-width:0}
.mapSurface{position:relative}.mapSurface #lightCanvas,.mapSurface #trafficCanvas{position:absolute;inset:0;pointer-events:none;cursor:default}
.mapSurface{position:absolute;left:0;top:0;width:1152px;height:800px;transform-origin:0 0}
.mapSurface canvas{width:1152px;height:800px}
#mapPlayer{position:absolute;z-index:4;width:15px;height:11px;border:2px solid #102534;border-radius:45% 65% 65% 45%;
 background:#f5c773;box-shadow:0 0 0 2px #64f4df,0 0 9px #64f4df;pointer-events:none}
.mapTools{position:absolute;z-index:8;top:8px;left:8px;display:flex;align-items:center;gap:5px;
 padding:4px 8px;background:#122239;border-radius:8px}.mapTools button{width:auto;padding:5px 9px;margin:0}
#walkStatus{position:absolute;z-index:8;bottom:8px;left:8px;background:#122239;padding:5px 8px;border-radius:6px;pointer-events:none}
.cycleControls{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:10px 14px;background:#122239}
.cycleControls button{width:auto}.cycleControls input{flex:1;min-width:100px}
.districtNav{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:8px 14px;background:#172b40}
.districtNav button{width:auto;text-align:center}.districtNav strong{min-width:140px}
.districtGrid{display:grid;grid-template-columns:repeat(3,minmax(70px,140px));gap:4px;padding:6px 14px}
.districtGrid button{width:auto;text-align:center}.districtGrid button[aria-current=true]{border-color:#64f4df;color:#64f4df}
.storyBar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 14px;background:#192b3d}
.storyBar button,#storyActions button{width:auto}
#storyAction{background:#64f4df;color:#102534;font-weight:bold}
#storyDialog{max-width:540px}#storyFrame{width:100%;height:auto;overflow:hidden}
#storyActions{display:flex;gap:6px;flex-wrap:wrap;margin-top:12px}
.panFrame{animation:storyPan linear both}
@keyframes storyPan{from{transform:scale(1) translateX(0)}to{transform:scale(1.08) translateX(-1%)}}
@media(prefers-reduced-motion:reduce){.panFrame{animation:none}}
canvas{display:block;width:100%;height:auto;image-rendering:pixelated;cursor:pointer}
aside{padding:12px;background:#122239;border-radius:10px}button{display:block;width:100%;text-align:left;margin:5px 0;padding:9px;background:#1b304b;border:1px solid #35516e;color:#e4efff;border-radius:7px;cursor:pointer}
button:hover,button:focus-visible{border-color:#64f4df}#story{color:#b8cce1;line-height:1.5}
#scene img{width:100%;image-rendering:pixelated;background:#091424;border-radius:8px}
#scene{margin:12px 0}#gallery img{width:100%;image-rendering:pixelated}
#roomView{max-width:900px;margin:18px auto;padding:14px}
#roomCanvas{width:100%;height:auto;image-rendering:pixelated;border:2px solid #35516e}
#roomInfo{min-height:2em;color:#b8cce1}
dialog{background:#122239;color:#e4efff;border:1px solid #35516e;border-radius:12px;width:min(460px,94vw);max-height:90vh}
dialog::backdrop{background:#030b16b8;backdrop-filter:blur(2px)}
@media(prefers-reduced-transparency:reduce){dialog::backdrop{backdrop-filter:none;background:#030b16e0}}
.terminalTabs{display:flex;gap:4px;flex-wrap:wrap}.terminalTabs button{width:auto;flex:1;text-align:center}
.terminalTabs button[aria-pressed=true]{border-color:#64f4df;color:#64f4df}
.terminalRow{padding:10px;border:1px solid #35516e;border-radius:8px;margin:8px 0}
button:disabled{opacity:.45;cursor:default}
@media(max-width:720px){main{grid-template-columns:1fr}}
</style>
<header><h1>Anchor Districts</h1><p>World preview | Seed ${requestedSeed} | Use the arrows to move between blocks.</p></header>
<div id="districtView">
<nav class="districtNav" aria-label="District navigation">
<button data-dx="0" data-dy="-1" aria-label="North district">↑ North</button>
<button data-dx="-1" data-dy="0" aria-label="West district">← West</button>
<strong id="districtName" aria-live="polite">Lower Port</strong>
<button data-dx="1" data-dy="0" aria-label="East district">East →</button>
<button data-dx="0" data-dy="1" aria-label="South district">South ↓</button></nav>
<details><summary>District map</summary><div id="districtGrid" class="districtGrid"></div></details>
<section class="storyBar" aria-label="Chapter progress">
<strong id="storyObjective">Before the Launch</strong>
<button id="storyAction">Start / continue chapter</button><button id="storySkipVisit" hidden>Skip optional visit</button>
<button id="storyReset">Restart chapter</button><small id="storySaveStatus" aria-live="polite">Chapter progress is stored locally.</small>
</section>
<div class="cycleControls"><strong id="clockLabel">07:30</strong>
<input id="hourSlider" aria-label="Local hour" type="range" min="0" max="23.99" step="0.05" value="7.5">
<button id="cycleButton">Pause cycle</button>
<label><input id="trafficToggle" type="checkbox"> Moving vehicles</label></div>
<main><div class="map" id="mapViewport"><div class="mapSurface" id="mapSurface"><canvas id="map" width="1152" height="800"></canvas>
<canvas id="trafficCanvas" width="1152" height="800" aria-hidden="true"></canvas>
<canvas id="lightCanvas" width="1152" height="800" aria-hidden="true"></canvas>
<div id="mapPlayer" aria-label="Player"></div></div>
<div class="mapTools"><button id="zoomOut" aria-label="Zoom out">−</button><span id="mapZoom">115%</span>
<button id="zoomIn" aria-label="Zoom in">+</button></div><div id="walkStatus" aria-live="polite">Tap the map to walk</div></div>
<aside><b>Notable locations</b><div id="buttons"></div><h3 id="title">Explore Anchor</h3><p id="story">Choose a location to read its story.</p>
<div id="scene" hidden><img id="sceneImage" alt="Interior concept"></div>
<button id="enterHome" hidden>Enter home</button>
<details><summary>Ship gallery</summary><div id="gallery"></div></details></aside></main></div>
<section id="roomView" hidden><h2 id="roomTitle">Home Alley</h2>
<p>Move with WASD, arrow keys or tap the floor. Select objects to inspect them. Select the terminal or press E nearby to open it.</p>
<canvas id="roomCanvas" width="240" height="160" tabindex="0" aria-label="Home interior"></canvas>
<p id="roomInfo" aria-live="polite">Your old room above the lower streets.</p>
<button id="leaveHome">Leave home</button>
<dialog id="terminalDialog" aria-labelledby="terminalTitle">
<h2 id="terminalTitle">Home terminal</h2>
<nav class="terminalTabs" aria-label="Terminal sections">
<button data-terminal-tab="Inventory">Inventory</button>
<button data-terminal-tab="Research">Research</button>
<button data-terminal-tab="Production">Production</button>
<button data-terminal-tab="Notes">Notes</button>
<button data-terminal-tab="Status">Status</button>
</nav><div id="terminalBody"></div><button id="closeTerminal">Close terminal</button>
</dialog></section>
<dialog id="storyDialog" aria-labelledby="storyTitle">
<h2 id="storyTitle">Before the Launch</h2>
<canvas id="storyFrame" width="640" height="260" hidden aria-hidden="true"></canvas>
<div id="storyContent" aria-live="polite"></div>
<div id="storyActions"></div><button id="storyClose">Close</button>
</dialog>
<script>
const world=${JSON.stringify(world)};
let activeDistrict=world.find(d=>d.id==='center'),map=activeDistrict.map;
const art=${JSON.stringify(artData)};
const facadeLayout=${facadeLayout.toString()};
const drawStreetDetails=${drawStreetDetails.toString()};
const drawFacadeDetails=${drawFacadeDetails.toString()};
const interiors={};
for(const [key,label] of [['pilot','Elenar’s rebuilt skiff'],['courier','Courier concept'],['hauler','Hauler concept']]){
 const p=document.createElement('p');p.textContent=label;
 const img=document.createElement('img');img.src=art[key];img.alt=label;
 document.getElementById('gallery').append(p,img);
}
const canvas=document.getElementById('map'), ctx=canvas.getContext('2d');
let places=map.layers.find(l=>l.type==='objectgroup').objects;
let vegetation=map.layers.find(l=>l.name==='Native growth').objects;
let lampObjects=map.layers.find(l=>l.name==='Street lighting').objects;
const lampSprite=new Image();lampSprite.src=art.streetLamp;lampSprite.onload=()=>draw(selectedId);
const plants=Object.fromEntries(['canopy','frond','pod'].map(k=>{
 const sprite=new Image();sprite.src=art[k];sprite.onload=()=>draw(selectedId);return [k,sprite];
}));
const matureTree=new Image();matureTree.src=art.matureCanopy;matureTree.onload=()=>draw(selectedId);
const img=new Image(); img.src='data:image/png;base64,${atlas.toString('base64')}';
const skiff=new Image();skiff.src=art.pilot;skiff.onload=()=>draw(selectedId);
let selectedId=0;
function refreshInteriors(){
 for(const key of Object.keys(interiors))delete interiors[key];
 for(const p of places)interiors[p.name]=p.properties.find(v=>v.name==='interior')?.value;
}
refreshInteriors();
function show(p){document.getElementById('title').textContent=p.properties[0].value;document.getElementById('story').textContent=p.properties[1].value;
document.getElementById('sceneImage').src=art[interiors[p.name]];document.getElementById('scene').hidden=false;
document.getElementById('enterHome').hidden=!interiors[p.name]?.startsWith('home');
selectedHome=interiors[p.name];
document.getElementById('roomTitle').textContent=p.properties[0].value;
selectedId=p.id;draw(p.id);}
function draw(selected=0){if(!img.complete||!img.naturalWidth)return;
ctx.clearRect(0,0,1152,800);
for(const l of map.layers.filter(l=>l.type==='tilelayer'))for(let i=0;i<l.data.length;i++){
const n=l.data[i]-1;if(n<0)continue;
ctx.drawImage(img,(n%37)*16,Math.floor(n/37)*16,16,16,(i%72)*16,Math.floor(i/72)*16,16,16);}
drawStreetDetails(ctx);drawFacadeDetails(ctx,places,facadeLayout);
for(const p of vegetation){
 const sprite=p.width>16?matureTree:plants[p.name];
 if(p.width>16){
  ctx.fillStyle='#40584e';ctx.fillRect(p.x+2,p.y+4,p.width-4,p.height-6);
 }
 if(sprite.complete&&sprite.naturalWidth)ctx.drawImage(sprite,p.x,p.y,p.width,p.height);
}
if(lampSprite.complete&&lampSprite.naturalWidth)for(const p of lampObjects)ctx.drawImage(lampSprite,p.x,p.y-8);
if(activeDistrict.id==='center'&&skiff.complete&&skiff.naturalWidth)ctx.drawImage(skiff,55*16+14,22*16+20,164,93);
for(const p of places.filter(p=>p.type==='story_location'||p.properties.some(v=>v.name==='featured'&&v.value))){const x=p.x+p.width/2,y=p.y+8;
ctx.beginPath();ctx.arc(x,y,9,0,Math.PI*2);ctx.fillStyle=p.id===selected?'#ffca75':'#0c3347';ctx.fill();
ctx.strokeStyle='#64f4df';ctx.lineWidth=1.5;ctx.stroke();ctx.fillStyle='#fff';ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(p.id,x,y);}}
img.onload=()=>draw();
function locationButtons(){
 const list=document.getElementById('buttons');list.replaceChildren();
 for(const p of places.filter(p=>p.type==='story_location'||p.properties.some(v=>v.name==='featured'&&v.value))){
  const b=document.createElement('button');b.textContent=p.properties[0].value;b.onclick=()=>show(p);list.appendChild(b);
 }
}
locationButtons();
function updateNavigation(){
 document.getElementById('districtName').textContent=activeDistrict.name;
 for(const b of document.querySelectorAll('[data-dx]')){
  b.disabled=!world.some(d=>d.x===activeDistrict.x+Number(b.dataset.dx)&&d.y===activeDistrict.y+Number(b.dataset.dy));
 }
 for(const b of document.querySelectorAll('[data-district]'))
  b.setAttribute('aria-current',String(b.dataset.district===activeDistrict.id));
}
function switchDistrict(id,fromWalk=false){
 const next=world.find(d=>d.id===id);if(!next||next===activeDistrict)return;
 activeDistrict=next;map=next.map;
 places=map.layers.find(l=>l.type==='objectgroup').objects;
 vegetation=map.layers.find(l=>l.name==='Native growth').objects;
 lampObjects=map.layers.find(l=>l.name==='Street lighting').objects;
 selectedId=0;refreshInteriors();locationButtons();updateNavigation();
 document.getElementById('title').textContent='Explore '+next.name;
 document.getElementById('story').textContent='Select a building to inspect it.';
 document.getElementById('scene').hidden=true;document.getElementById('enterHome').hidden=true;
 draw();lightScene();resetTraffic();
 if(!fromWalk)placePlayerInDistrict(next);
}
function moveDistrict(dx,dy){
 const next=world.find(d=>d.x===activeDistrict.x+dx&&d.y===activeDistrict.y+dy);
 if(next)walkToBlock(next.id);
}
for(const b of document.querySelectorAll('[data-dx]'))
 b.onclick=()=>moveDistrict(Number(b.dataset.dx),Number(b.dataset.dy));
for(const d of world){
 const b=document.createElement('button');b.textContent=d.name;b.dataset.district=d.id;
 b.style.gridColumn=String(d.x+1);b.style.gridRow=String(d.y+1);
 b.onclick=()=>walkToBlock(d.id);document.getElementById('districtGrid').appendChild(b);
}
updateNavigation();
window.addEventListener('keydown',e=>{
 if(document.getElementById('districtView').hidden||document.getElementById('storyDialog').open||e.target?.matches?.('input,textarea,select'))return;
 const delta={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
 if(delta&&e.altKey){e.preventDefault();moveDistrict(...delta);}
});
canvas.onclick=e=>{const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*1152/r.width,y=(e.clientY-r.top)*800/r.height;
const p=places.find(p=>x>=p.x&&x<=p.x+p.width&&y>=p.y&&y<=p.y+p.height);
if(p){show(p);walkToLocation(p);}else walkToMapPoint(x,y);};
${interiorScript}
${terminalScript}
${daylightScript}
${trafficScript}
${walkingScript}
${makeStoryScript(chapterData)}
</script></html>`;
writeFileSync(join(out, 'preview.html'), preview);
console.log('Generated Anchor district: public/anchor/preview.html and anchor-district.json');
