import test from 'node:test';
import assert from 'node:assert/strict';
import { flightTrailStart } from '../src/ui/flightVisuals';

test('flight trails stay behind the craft and never extend before departure', () => {
  assert.deepEqual(flightTrailStart({ x: 0, y: 0 }, { x: 5, y: 0 }), { x: 0, y: 0 });
  assert.deepEqual(flightTrailStart({ x: 0, y: 0 }, { x: 100, y: 0 }), { x: 72, y: 0 });
  const start = flightTrailStart({ x: 0, y: 0 }, { x: 60, y: 80 }, 20);
  assert.deepEqual(start, { x: 48, y: 64 });
  assert.deepEqual(flightTrailStart({ x: 4, y: 3 }, { x: 4, y: 3 }), { x: 4, y: 3 });
});
