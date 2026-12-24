import { createStoryEngine } from './anchor-story-engine.mjs';

export function makeStoryScript(chapterData) { return `
const chapter=${JSON.stringify(chapterData)};
const createStoryEngine=${createStoryEngine.toString()};
const storyStorageKey='starward.anchor.chapter01.v1';
let savedStory=null;
try{savedStory=JSON.parse(localStorage.getItem(storyStorageKey)||'null');}catch{}
let storyEngine=createStoryEngine(chapter,savedStory);
const storyDialog=document.getElementById('storyDialog');
const storyContent=document.getElementById('storyContent');
const storyActions=document.getElementById('storyActions');
const storyFrame=document.getElementById('storyFrame');
const storyFrameCtx=storyFrame.getContext('2d');
let cinematicTimer=0;
const storyTargets={
 home_morning:['center','PlayerHome'],home_terminal:['center','PlayerHome'],
 workshop_intro:['center','ElenarWorkshop'],lantern_quarter:['lantern','LanternBakery'],
 launch_pad:['center','LaunchPad'],first_flight:['center','LaunchPad'],
};
function saveStory(){
 try{localStorage.setItem(storyStorageKey,JSON.stringify(storyEngine.snapshot()));
  document.getElementById('storySaveStatus').textContent='Progress saved on this device.';
 }catch{document.getElementById('storySaveStatus').textContent='Storage unavailable. Progress lasts this session.';}
}
function storyButton(text,fn,parent=storyActions){
 const b=document.createElement('button');b.textContent=text;b.onclick=fn;parent.appendChild(b);
}
function updateStoryHud(){
 const s=storyEngine.snapshot(),scene=storyEngine.scene(),target=storyTargets[scene.id];
 document.getElementById('storyObjective').textContent=s.completed?'Chapter complete':
  chapter.title+' · '+(world.find(d=>d.id===target[0])?.name||'Anchor');
 document.getElementById('storyAction').textContent=s.completed?'Review completion':
  isAtStoryTarget(target)?'Play scene':'Walk to scene';
 document.getElementById('storySkipVisit').hidden=scene.id!=='lantern_quarter'||s.completed;
}
function closeStory(){
 clearTimeout(cinematicTimer);cinematicTimer=0;
 if(storyDialog.open)storyDialog.close();
}
function storyProgress(action){
 clearTimeout(cinematicTimer);cinematicTimer=0;action();saveStory();updateStoryHud();closeStory();
}
function cinematicFrame(scene){
 const c=storyFrameCtx;c.clearRect(0,0,640,260);
 if(scene.id==='home_morning'){
  const room=new Image();
  room.onload=()=>{
   if(!storyDialog.open||storyEngine.scene().id!==scene.id)return;
   c.drawImage(room,0,0,640,260);
  };
  room.src=art.home;
 }else{
  const sky=c.createLinearGradient(0,0,0,260);
  sky.addColorStop(0,'#081221');sky.addColorStop(.65,'#243f58');sky.addColorStop(1,'#d6aa62');
  c.fillStyle=sky;c.fillRect(0,0,640,260);
  c.fillStyle='#dce8ed';
  for(let i=0;i<70;i++)c.fillRect((i*137)%640,(i*71)%155,i%4===0?2:1,1);
  if(skiff.complete&&skiff.naturalWidth)c.drawImage(skiff,230,90,180,102);
 }
}
function renderStory(){
 clearTimeout(cinematicTimer);
 storyContent.replaceChildren();storyActions.replaceChildren();
 const s=storyEngine.snapshot(),scene=storyEngine.scene(),node=storyEngine.node();
 storyFrame.hidden=s.completed||scene.type!=='cinematic';
 storyFrame.classList.remove('panFrame');
 if(s.completed){
  const p=document.createElement('p');p.textContent='The pilot has left Anchor. Chapter 01 is complete.';storyContent.appendChild(p);
  if(typeof location!=='undefined'&&['http:','https:'].includes(location.protocol))
   storyButton('Return to space map',()=>location.assign(new URL('../',location.href).href));
  storyButton('Close',closeStory);return;
 }
 if(scene.type==='cinematic'){
  cinematicFrame(scene);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!reduced){
   storyFrame.style.animationDuration=scene.durationSeconds+'s';storyFrame.classList.add('panFrame');
   cinematicTimer=setTimeout(()=>storyProgress(()=>storyEngine.advance()),scene.durationSeconds*1000);
  }
  const p=document.createElement('p');p.textContent=scene.id==='home_morning'?'Morning on Anchor':'Leaving Anchor';
  storyContent.appendChild(p);
  const caption=document.createElement('small');caption.textContent='Sound cue · '+scene.audioCue;storyContent.appendChild(caption);
  const notes=document.createElement('details'),summary=document.createElement('summary'),cue=document.createElement('p');
  summary.textContent='Camera notes';cue.textContent=scene.cameraCue;notes.append(summary,cue);storyContent.appendChild(notes);
  storyButton(reduced?'Continue':'Skip scene',()=>storyProgress(()=>storyEngine.advance()));
 }else if(node){
  const speaker=document.createElement('strong');speaker.textContent=node.speaker;
  const line=document.createElement('p');line.textContent=node.text;storyContent.append(speaker,line);
  if(node.choices?.length)node.choices.forEach((choice,i)=>storyButton(choice.text,()=>{
   storyEngine.choose(i);saveStory();updateStoryHud();renderStory();
  }));
  else storyButton('Continue',()=>storyProgress(()=>storyEngine.advance()));
 }
}
function openStory(){
 const s=storyEngine.snapshot(),target=storyTargets[storyEngine.scene().id];
 if(!s.completed){
  if(!isAtStoryTarget(target)){walkToStory(target,openStory);return;}
  stopWalking();
  const place=places.find(p=>p.name===target[1]);if(place)show(place);
 }
 storyDialog.showModal();renderStory();
}
document.getElementById('storyAction').onclick=openStory;
document.getElementById('storySkipVisit').onclick=()=>storyProgress(()=>storyEngine.skipOptional());
document.getElementById('storyClose').onclick=closeStory;
storyDialog.addEventListener('close',()=>{clearTimeout(cinematicTimer);cinematicTimer=0;});
document.getElementById('storyReset').onclick=()=>{
 if(!confirm('Restart Chapter 01?'))return;
 storyEngine=createStoryEngine(chapter);saveStory();updateStoryHud();
};
updateStoryHud();
`; }
