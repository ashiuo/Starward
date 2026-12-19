export const terminalScript = `
const terminalDialog=document.getElementById('terminalDialog');
const terminalBody=document.getElementById('terminalBody');
const terminalState={
 cargo:{Scrap:6,'Research data':4,'Spare parts':1},
 locker:{Scrap:0,'Research data':0,'Spare parts':0},
 researched:false,job:null
};
let terminalTab='Inventory',terminalTimer=0;
function openTerminal(){
 keys.clear();target=null;terminalTab='Inventory';renderTerminal();terminalDialog.showModal();
 terminalTimer=setInterval(()=>{
  if(finishJob())renderTerminal();
  const countdown=document.getElementById('jobCountdown');
  if(countdown&&terminalState.job)countdown.textContent='Spare parts in progress · '+Math.max(1,Math.ceil((terminalState.job.end-Date.now())/1000))+'s remaining';
 },500);
}
function finishJob(){
 if(!terminalState.job||Date.now()<terminalState.job.end)return false;
 terminalState.cargo[terminalState.job.output]=(terminalState.cargo[terminalState.job.output]||0)+1;
 terminalState.job=null;return true;
}
function addText(tag,text,parent=terminalBody){
 const el=document.createElement(tag);el.textContent=text;parent.appendChild(el);return el;
}
function action(label,fn,disabled=false,parent=terminalBody){
 const b=document.createElement('button');b.textContent=label;b.disabled=disabled;
 b.onclick=()=>{fn();renderTerminal();};parent.appendChild(b);
}
function renderTerminal(){
 finishJob();terminalBody.replaceChildren();
 for(const b of document.querySelectorAll('[data-terminal-tab]')){
  b.setAttribute('aria-pressed',String(b.dataset.terminalTab===terminalTab));
 }
 const s=terminalState;
 if(terminalTab==='Inventory'){
  addText('p','Personal cargo and home storage.');
  for(const item of Object.keys(s.cargo)){
   const row=document.createElement('div');row.className='terminalRow';terminalBody.appendChild(row);
   addText('strong',item,row);addText('p','Cargo '+s.cargo[item]+' · Locker '+s.locker[item],row);
   action('Store 1',()=>{s.cargo[item]--;s.locker[item]++;},s.cargo[item]<1,row);
   action('Retrieve 1',()=>{s.locker[item]--;s.cargo[item]++;},s.locker[item]<1,row);
  }
 }else if(terminalTab==='Research'){
  addText('h3','Salvage fabrication');
  addText('p','Study recovered designs to unlock a spare-parts recipe. Cost 3 research data.');
  action(s.researched?'Research complete':'Start research',()=>{
   s.cargo['Research data']-=3;s.researched=true;
  },s.researched||s.cargo['Research data']<3);
 }else if(terminalTab==='Production'){
  addText('p','Workshop fabrication queue');
  if(s.job)addText('p','Spare parts in progress · '+Math.max(1,Math.ceil((s.job.end-Date.now())/1000))+'s remaining').id='jobCountdown';
  addText('h3','Spare parts');
  addText('p','2 scrap → 1 spare part · 8 seconds');
  action('Queue batch',()=>{s.cargo.Scrap-=2;s.job={output:'Spare parts',end:Date.now()+8000};},
    !s.researched||!!s.job||s.cargo.Scrap<2);
  if(!s.researched)addText('p','Unlock this recipe in Research.');
 }else if(terminalTab==='Notes'){
  addText('h3','Elenar’s message');
  addText('p','Keep your parts dry. Check the seals before launch. And come back with a story.');
  addText('h3','Local directory');
  addText('p','Elenar’s Workshop · Spaceport Terminal · Market Flat');
 }else{
  addText('h3','Home terminal');
  addText('p','Local connection active');
  addText('p','Research '+(s.researched?'complete':'available')+' · Fabricator '+(s.job?'busy':'idle'));
 }
}
for(const b of document.querySelectorAll('[data-terminal-tab]')){
 b.onclick=()=>{terminalTab=b.dataset.terminalTab;renderTerminal();};
}
document.getElementById('closeTerminal').onclick=()=>terminalDialog.close();
terminalDialog.addEventListener('close',()=>{clearInterval(terminalTimer);terminalTimer=0;roomCanvas.focus();});
`;
