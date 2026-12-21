export function createSharkState(spawn, config, index) {
  return {
    id: spawn.shark, x: spawn.x, y: spawn.y,
    originX: spawn.x, originY: spawn.y, phase: index * Math.PI / 2,
    facing: 1, noticed: false,
    speed: spawn.movement.speed ?? config.sharkWanderSpeed,
    range: spawn.movement.range ?? config.sharkWanderRange,
    floor: Boolean(spawn.movement.floor), leap: Boolean(spawn.movement.leap),
    elapsed: index * 1.5
  };
}

export function stepShark(shark, player, zone, config, seconds) {
  shark.elapsed += seconds;
  const dx = player.x - shark.x;
  const dy = player.y - shark.y;
  shark.noticed = Math.hypot(dx, dy) < config.sharkNoticeRadius;
  const oldX = shark.x;
  shark.phase += config.sharkWanderFrequency * seconds *
    (shark.noticed ? config.sharkNoticeSlowdown : 1);
  const desiredX = shark.originX + Math.sin(shark.phase) * shark.range;
  const step = shark.speed * seconds * (shark.noticed ? config.sharkNoticeSlowdown : 1);
  shark.x += Math.max(-step, Math.min(step, desiredX - shark.x));
  shark.x = Math.max(config.sharkWidth / 2, Math.min(zone.width - config.sharkWidth / 2, shark.x));
  shark.y = shark.floor ? shark.originY :
    shark.originY + Math.sin(shark.phase * 2) * config.bobAmplitude * (shark.noticed ? 0 : 2);
  if (shark.leap && !shark.noticed) {
    const leapTime = shark.elapsed % config.sharkLeapInterval;
    if (leapTime < config.sharkLeapDuration) {
      shark.y -= Math.sin(Math.PI * leapTime / config.sharkLeapDuration) * config.sharkLeapHeight;
    }
  }
  if (shark.noticed && Math.abs(dx) > 2) shark.facing = Math.sign(dx);
  else if (Math.abs(shark.x - oldX) > 0.001) shark.facing = Math.sign(shark.x - oldX);
}

export function nearestShark(sharks, player, radius) {
  let nearest = null;
  let distance = radius;
  for (const shark of sharks) {
    const current = Math.hypot(shark.x - player.x, shark.y - player.y);
    if (current <= distance) { nearest = shark; distance = current; }
  }
  return nearest;
}
