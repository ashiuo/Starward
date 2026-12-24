// Shared by the game and the generated preview.
/** @param {any} chapter @param {any} saved */
export function createStoryEngine(chapter, saved=null) {
  const scenes=new Map(chapter.scenes.map(s=>[s.id,s]));
  const first=chapter.scenes[0].id;
  const validScene=saved&&scenes.has(saved.sceneId);
  let state={
    sceneId:validScene?saved.sceneId:first,
    nodeId:validScene&&typeof saved.nodeId==='string'?saved.nodeId:null,
    flags:validScene&&saved.flags&&typeof saved.flags==='object'?{...saved.flags}:{},
    completed:!!(validScene&&saved.completed),
  };
  function scene(){return scenes.get(state.sceneId);}
  function node(){
    const nodes=scene().nodes||[];
    return nodes.find(n=>n.id===state.nodeId)||nodes[0]||null;
  }
  if(state.nodeId&&!scene().nodes?.some(n=>n.id===state.nodeId))state.nodeId=null;
  function effects(n){
    for(const e of n?.effects||[])if(e.type==='setFlag'&&typeof e.key==='string')
      state.flags[e.key]=e.value;
  }
  function go(id){
    if(id==='game_start'){state.completed=true;state.nodeId=null;return;}
    if(!scenes.has(id))throw new Error('Unknown story scene: '+id);
    state.sceneId=id;state.nodeId=null;
  }
  function advance(){
    if(state.completed)return;
    const s=scene(),n=node();
    if(s.type==='cinematic'){go(s.nextSceneId);return;}
    if(!n||n.choices?.length)return;
    effects(n);
    // Staying returns control to the pad and keeps launch available.
    if(n.id==='decision_stay'){go('launch_pad');return;}
    if(n.endDialogue||n.nextSceneId){go(n.nextSceneId||s.nextSceneId);return;}
    throw new Error('Dialogue node has no continuation: '+n.id);
  }
  function choose(index){
    if(state.completed)return;
    const n=node(),choice=n?.choices?.[index];
    if(!choice)throw new Error('Invalid dialogue choice');
    if(!scene().nodes.some(x=>x.id===choice.nextNodeId))throw new Error('Unknown dialogue node');
    effects(n);state.nodeId=choice.nextNodeId;
  }
  function skipOptional(){
    if(scene().id==='lantern_quarter'&&!state.completed)go('launch_pad');
  }
  return {scene,node,advance,choose,skipOptional,
    snapshot:()=>({...state,flags:{...state.flags}})};
}
