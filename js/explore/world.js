// Coordinates and transitions are shared by movement, streaming and the map.
export function regionAt(zones, x, y) {
  return zones.find(z => x >= z.worldPosition.x && x < z.worldPosition.x + z.width &&
    y >= z.worldPosition.y && y < z.worldPosition.y + z.height);
}

export function resolveWorldPosition(zones, current, x, y, radius, floorDepth) {
  let zone = current;
  const find = id => zones.find(z => z.id === id);
  const p = zone.worldPosition;
  const crosses = (id, coordinate, axis) => {
    const next = find(id);
    if (!next) return false;
    const start = next.worldPosition[axis];
    return coordinate >= start + radius && coordinate < start + (axis === 'x' ? next.width : next.height) - radius;
  };
  if (x < p.x && crosses(zone.connections.left,y,'y')) zone = find(zone.connections.left);
  else if (x >= p.x + zone.width && crosses(zone.connections.right,y,'y')) zone = find(zone.connections.right);
  if (y < zone.worldPosition.y && crosses(zone.connections.up,x,'x')) zone = find(zone.connections.up);
  else if (y >= zone.worldPosition.y + zone.height && crosses(zone.connections.down,x,'x')) zone = find(zone.connections.down);
  const { x: left, y: top } = zone.worldPosition;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  // Open edges allow the centre to cross; closed edges keep the swimmer clear.
  const minX = crosses(zone.connections.left,y,'y') ? left : left + radius;
  const maxX = crosses(zone.connections.right,y,'y') ? left + zone.width - 0.001 : left + zone.width - radius;
  const minY = crosses(zone.connections.up,x,'x') ? top : top + radius;
  const maxY = crosses(zone.connections.down,x,'x') ? top + zone.height - 0.001 : top + zone.height - floorDepth - radius;
  return { zone, x: clamp(x, minX, maxX), y: clamp(y, minY, maxY) };
}

export function streamedRegions(zone) {
  return new Set([zone.id, ...Object.values(zone.connections)]);
}

export function createWorldProgress(storage) {
  const key = 'sharkExplore:world:v1';
  let data = { visited: [], location: null };
  try {
    const raw = JSON.parse(storage?.getItem(key) || 'null');
    if (raw) {
      if (Array.isArray(raw.visited)) data.visited = [...new Set(raw.visited.filter(id => typeof id === 'string'))];
      if (raw.location && typeof raw.location.id === 'string' && Number.isFinite(raw.location.x) && Number.isFinite(raw.location.y)) data.location = raw.location;
    }
  } catch { /* Keep progress in memory when storage is unavailable. */ }
  const persist = () => { try { storage?.setItem(key, JSON.stringify(data)); } catch {} };
  return {
    get visited() { return new Set(data.visited); },
    get location() { return data.location && { ...data.location }; },
    visit(id) { if (!data.visited.includes(id)) { data.visited.push(id); persist(); } },
    locate(id, x, y) { data.location = { id, x, y }; persist(); }
  };
}
