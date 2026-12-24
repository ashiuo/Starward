export const SURFACE_VIEW = { width: 240, height: 135 } as const;
export const SURFACE_WORLD = { width: 720, height: 405 } as const;
export const clampSurface = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export function surfaceCamera(player: { x: number; y: number }): { x: number; y: number } {
  return {
    x: clampSurface(player.x - SURFACE_VIEW.width / 2, 0, SURFACE_WORLD.width - SURFACE_VIEW.width),
    y: clampSurface(player.y - SURFACE_VIEW.height / 2, 0, SURFACE_WORLD.height - SURFACE_VIEW.height),
  };
}

export function surfaceStick(dx: number, dy: number): { x: number; y: number } {
  const length = Math.hypot(dx, dy);
  if (length < 0.12) return { x: 0, y: 0 };
  const scale = Math.min(1, length) / length;
  return { x: dx * scale, y: dy * scale };
}
