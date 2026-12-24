import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { AnchorDistrictScene } from '../src/ui/anchorDistrict';

test('district keyboard movement, crossing and interior return preserve position', async () => {
  const listeners = new Map<string, (event: any) => void>();
  const frames = new Map<number, FrameRequestCallback>();
  let frameId = 0;
  const context = new Proxy({}, { get: (_target, key) => key === 'measureText' ? () => ({ width: 30 }) : () => {} });
  const canvas = () => ({
    width: 1152, height: 800, style: { setProperty() {}, removeProperty() {} },
    getContext: () => context, addEventListener() {}, removeEventListener() {}, focus() {},
  });
  const globals = globalThis as any;
  const previous = new Map(['window', 'document', 'Image', 'HTMLElement', 'fetch', 'requestAnimationFrame', 'cancelAnimationFrame'].map(key => [key, globals[key]]));
  globals.window = { addEventListener: (key: string, fn: (event: any) => void) => listeners.set(key, fn), removeEventListener() {}, matchMedia: () => ({ matches: true }) };
  globals.document = { createElement: canvas };
  globals.HTMLElement = class {};
  globals.Image = class { complete = false; naturalWidth = 0; };
  globals.fetch = async (url: string) => ({ ok: true, json: async () => JSON.parse(await readFile(`public${url}`, 'utf8')) });
  globals.requestAnimationFrame = (fn: FrameRequestCallback) => { frames.set(++frameId, fn); return frameId; };
  globals.cancelAnimationFrame = (id: number) => frames.delete(id);
  try {
    const scene = new AnchorDistrictScene(canvas() as unknown as HTMLCanvasElement, () => {});
    await scene.setDistrict('center');
    const internal = scene as unknown as { player: { x: number; y: number }; crossDistrict(x: number, y: number): Promise<void> };
    const before = { ...internal.player };
    listeners.get('keydown')!({ key: 'd', target: null, preventDefault() {} });
    assert.notDeepEqual(internal.player, before);
    listeners.get('keyup')!({ key: 'd' });
    await internal.crossDistrict(1200, 400);
    assert.equal(scene.activeDistrict, 'foundry');
    const outside = { ...internal.player };
    scene.enterHome();
    assert.equal(scene.inHome, true);
    scene.leaveHome();
    assert.deepEqual(internal.player, outside);
    scene.destroy();
  } finally {
    for (const [key, value] of previous) {
      if (value === undefined) delete globals[key];
      else globals[key] = value;
    }
  }
});
