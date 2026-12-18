export function flightTrailStart(
  origin: { x: number; y: number },
  position: { x: number; y: number },
  length = 28,
): { x: number; y: number } {
  const dx = position.x - origin.x;
  const dy = position.y - origin.y;
  const distance = Math.hypot(dx, dy);
  if (distance <= length || distance === 0) return origin;
  const scale = length / distance;
  return { x: position.x - dx * scale, y: position.y - dy * scale };
}
