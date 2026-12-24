import test from 'node:test';
import assert from 'node:assert/strict';
import { PlanetSurfaceScene } from '../src/ui/planetSurface';
import { createFreshState } from '../src/scripts/state';

test('touch pad moves the explorer and clicks use the scrolled camera', () => {
  const globals = globalThis as any;
  const keys = ['window', 'document', 'HTMLElement', 'requestAnimationFrame', 'cancelAnimationFrame'];
  const previous = new Map(keys.map(key => [key, globals[key]]));
  const frames = new Map<number, FrameRequestCallback>();
  let frameId = 0, time = 0;
  const ctx = new Proxy({}, { get: (_target, key) => key === 'createImageData'
    ? (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => {} });
  function element(width: number, height: number) {
    const handlers = new Map<string, (event: any) => void>();
    return { handlers, width, height, style: { setProperty() {} }, classList: { add() {}, remove() {} },
      getContext: () => ctx, getBoundingClientRect: () => ({ left: 0, top: 0, width, height }),
      addEventListener: (key: string, fn: (event: any) => void) => handlers.set(key, fn),
      removeEventListener: (key: string) => handlers.delete(key), focus() {}, setPointerCapture() {} };
  }
  const canvas = element(240, 135), pad = element(100, 100);
  globals.window = { addEventListener() {}, removeEventListener() {} };
  globals.document = { createElement: () => element(0, 0) };
  globals.HTMLElement = class {};
  globals.requestAnimationFrame = (fn: FrameRequestCallback) => { frames.set(++frameId, fn); return frameId; };
  globals.cancelAnimationFrame = (id: number) => frames.delete(id);
  function advance(count: number) {
    for (let i = 0; i < count; i++) {
      const next = [...frames.entries()][0]; assert.ok(next);
      frames.delete(next[0]); time += 16; next[1](time);
    }
  }
  try {
    const state = createFreshState('slot-1', 1000);
    const planet = state.sector.nodes[0].system!.pois.find(p => p.kind === 'planet')!;
    let position = { x: 350, y: 200 };
    const scene = new PlanetSurfaceScene(canvas as unknown as HTMLCanvasElement, planet, 42, () => {}, 0,
      position, p => { position = p; }, pad as unknown as HTMLElement);
    pad.handlers.get('pointerdown')!({ pointerId: 1, clientX: 100, clientY: 50, preventDefault() {} });
    advance(65);
    assert.ok(position.x > 375);
    pad.handlers.get('pointerup')!({ pointerId: 1 });
    const stopped = position.x; advance(10); assert.equal(position.x, stopped);
    canvas.handlers.get('click')!({ clientX: 220, clientY: 67.5 });
    advance(200);
    assert.ok(position.x > 460, 'click destination includes camera offset');
    scene.destroy();
  } finally {
    for (const [key, value] of previous) {
      if (value === undefined) delete globals[key]; else globals[key] = value;
    }
  }
});
