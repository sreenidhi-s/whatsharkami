import { SHARKS } from '../sharks.js';
import { EXPLORE_CONFIG as config } from './config.js';

export const SHARK_MOVEMENT = Object.freeze({
  whale: { speed: 3, range: 100 },
  thresher: { speed: 9, range: 75 },
  spinner: { speed: 12, range: 65, leap: true },
  cookiecutter: { speed: 5, range: 45 },
  wobbegong: { speed: 0, range: 0, floor: true },
  epaulette: { speed: 6, range: 50, floor: true },
  nurse: { speed: 5, range: 55, floor: true },
  lemon: { speed: 8, range: 70 },
  tangerine: { speed: 7, range: 55, floor: true }
});

// Proposed world coordinates are in game pixels. Adjacent rectangles share an edge.
const regions = [
  ['eastern-pacific', 'Eastern Pacific', -1440, 540, 'temperate coastal water', ['thresher', 'hammerhead']],
  ['caribbean', 'Caribbean & Atlantic', 1440, 540, 'bright tropical water', ['nurse', 'lemon', 'spinner', 'tangerine']],
  ['open-blue', 'Open Blue', 2880, 540, 'open ocean', ['whale']],
  ['coral-reef', 'Coral Reef', 4320, 540, 'warm reef shallows', ['epaulette', 'wobbegong', 'tiger']],
  ['kelp-forest', 'Southern Kelp Forest', 7200, 540, 'temperate kelp water', ['greatwhite']],
  ['arctic', 'Arctic', 2880, 0, 'icy northern water', ['greenland']],
  ['deep-sea', 'Deep Sea', 2880, 1080, 'dark deep water', ['goblin', 'cookiecutter']]
];

const connections = {
  'eastern-pacific': { right: 'caribbean' },
  caribbean: { left: 'eastern-pacific', right: 'open-blue' },
  'open-blue': { left: 'caribbean', right: 'coral-reef', up: 'arctic', down: 'deep-sea' },
  'coral-reef': { left: 'open-blue', right: 'kelp-forest' },
  'kelp-forest': { left: 'coral-reef' },
  arctic: { down: 'open-blue' },
  'deep-sea': { up: 'open-blue' }
};

export const EXPLORE_ZONES = Object.freeze(regions.map(([id, name, x, y, mood, sharks]) => ({
  id, name, mood, sharks,
  width: ['eastern-pacific','coral-reef'].includes(id) ? 2880 : config.regionWidth,
  height: id === 'coral-reef' ? 600 : ['eastern-pacific','caribbean'].includes(id) ? 810 : config.regionHeight,
  worldPosition: { x, y },
  connections: connections[id],
  layers: Object.entries(config.layerSpeeds).map(([key, speed]) => ({
    key, speed, asset: `assets/explore/bg-${id}-${key}.png`
  })),
  arrivalPoint: id === 'eastern-pacific' ? { x: 800, y: 550 } : id === 'caribbean' ? { x: 700, y: 520 } : { x: config.regionWidth / 2, y: config.regionHeight / 2 },
  spawnPoints: sharks.map((shark, index) => ({
    shark,
    asset: `assets/explore/shark-${shark}-swim.png`,
    x: (['eastern-pacific','coral-reef'].includes(id) ? 2880 : config.regionWidth) * (index + 1) / (sharks.length + 1),
    y: SHARK_MOVEMENT[shark]?.floor
      ? config.regionHeight - config.floorDepth - config.sharkHeight / 2 - 4
      : config.regionHeight * (0.3 + (index % 3) * 0.16),
    movement: SHARK_MOVEMENT[shark] || {},
    // Set these when the corresponding sprite sheet is supplied.
    frame: null
  }))
})));

export function validateRegions(zones = EXPLORE_ZONES, sharks = SHARKS) {
  const ids = new Set(zones.map(zone => zone.id));
  const errors = [];
  const opposite = { left: 'right', right: 'left', up: 'down', down: 'up' };
  if (ids.size !== zones.length) errors.push('Duplicate region ID');
  for (const zone of zones) {
    for (const id of zone.sharks) if (!sharks[id]) errors.push(`${zone.id}: unknown shark ${id}`);
    for (const [direction, target] of Object.entries(zone.connections)) {
      const neighbor = zones.find(z => z.id === target);
      if (!neighbor) { errors.push(`${zone.id}: unknown region ${target}`); continue; }
      if (!opposite[direction] || neighbor.connections[opposite[direction]] !== zone.id)
        errors.push(`${zone.id}: connection ${direction} is not reciprocal`);
      const { x, y } = zone.worldPosition;
      const n = neighbor.worldPosition;
      const overlapX = x < n.x + neighbor.width && n.x < x + zone.width;
      const overlapY = y < n.y + neighbor.height && n.y < y + zone.height;
      const aligned = {left:n.x+neighbor.width===x && overlapY, right:x+zone.width===n.x && overlapY,
        up:n.y+neighbor.height===y && overlapX, down:y+zone.height===n.y && overlapX}[direction];
      if (!aligned)
        errors.push(`${zone.id}: ${direction} boundary does not align`);
    }
  }
  return errors;
}
