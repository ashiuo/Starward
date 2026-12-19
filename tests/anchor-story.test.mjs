import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createStoryEngine } from '../tools/anchor-story-engine.mjs';
const chapter=JSON.parse(readFileSync(new URL('../src/story/chapter01.json',import.meta.url),'utf8'));

test('chapter links and node branches resolve',()=>{
  const ids=new Set(chapter.scenes.map(s=>s.id));
  assert.equal(ids.size,chapter.scenes.length);
  const nodes=new Set();
  for(const s of chapter.scenes){
    const local=new Set((s.nodes||[]).map(n=>n.id));
    if(s.nextSceneId)assert.ok(ids.has(s.nextSceneId)||s.nextSceneId==='game_start');
    for(const n of s.nodes||[]){
      assert.ok(!nodes.has(n.id));nodes.add(n.id);
      for(const c of n.choices||[])assert.ok(local.has(c.nextNodeId));
      if(n.nextSceneId)assert.ok(ids.has(n.nextSceneId));
    }
  }
});

test('launch, optional visit, save restoration and stay choice work',()=>{
  let engine=createStoryEngine(chapter);
  engine.advance();engine.choose(0);engine.advance();
  assert.equal(engine.scene().id,'workshop_intro');
  engine.choose(1);engine.choose(0);engine.choose(0);engine.choose(0);engine.choose(0);engine.advance();
  assert.equal(engine.scene().id,'lantern_quarter');
  assert.equal(engine.snapshot().flags.met_elenar,true);
  engine.skipOptional();
  engine.choose(1);engine.choose(0);engine.choose(1);engine.advance();
  assert.equal(engine.scene().id,'launch_pad');
  assert.equal(engine.snapshot().flags.hesitated,true);
  engine.choose(0);engine.choose(0);
  engine=createStoryEngine(chapter,JSON.parse(JSON.stringify(engine.snapshot())));
  assert.equal(engine.node().id,'decision_launch');
  engine.advance();assert.equal(engine.scene().id,'first_flight');
  engine.advance();
  assert.equal(engine.snapshot().completed,true);
  assert.equal(engine.snapshot().flags.launched,true);
});
