export function createPlayerState(zone, config) {
  return { x: zone.arrivalPoint.x, y: Math.min(zone.arrivalPoint.y, zone.height - config.floorDepth - config.playerRadius), vx: 0, vy: 0, facing: 1, target: null };
}

export function stepPlayer(player, input, zone, config, seconds, unbounded = false) {
  let { x: dx, y: dy } = input;
  if (dx || dy) player.target = null;
  else if (player.target) {
    dx = player.target.x - player.x;
    dy = player.target.y - player.y;
    if (Math.hypot(dx, dy) < config.arrivalDistance) {
      player.target = null;
      dx = dy = 0;
    }
  }
  const length = Math.hypot(dx, dy);
  if (length) { dx /= length; dy /= length; }
  const rate = (length ? config.playerAcceleration : config.playerDeceleration) * seconds;
  const approach = (value, target) => value + Math.max(-rate, Math.min(rate, target - value));
  player.vx = approach(player.vx, dx * config.playerSpeed);
  player.vy = approach(player.vy, dy * config.playerSpeed);
  const radius = config.playerRadius;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const nextX = player.x + player.vx * seconds;
  const nextY = player.y + player.vy * seconds;
  if (unbounded) {
    player.x = nextX;
    player.y = nextY;
    if (player.vx) player.facing = Math.sign(player.vx);
    return;
  }
  player.x = clamp(nextX, radius, zone.width - radius);
  player.y = clamp(nextY, radius, zone.height - config.floorDepth - radius);
  if (player.x !== nextX) player.vx = 0;
  if (player.y !== nextY) player.vy = 0;
  if (player.vx) player.facing = Math.sign(player.vx);
}
