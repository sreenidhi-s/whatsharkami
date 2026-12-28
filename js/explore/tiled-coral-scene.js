const ROOT = 'assets/explore/tiled/coral-reef';
const WIDTH = 576, HEIGHT = 324;
const LAYERS = [['surface', -30], ['distant', -20], ['seabed', -12], ['reef', -8], ['corals', -4]];

export function preloadTiledCoral(scene) {
  for (const [name] of LAYERS) scene.load.image('coral-native-' + name, ROOT + '/native/' + name + '.png');
  for (let i = 0; i < 11; i++) scene.load.image('tiled-coral-fish-' + i, ROOT + '/fish-' + i + '.png');
}

export function createTiledCoral(scene, zone) {
  const ox = zone.worldPosition.x, oy = zone.worldPosition.y;
  const bottom = zone.height - HEIGHT;
  const pieces = [];
  // Alternate native-size sections at their shared edges. Mirroring preserves
  // edge pixels without enlarging the artwork or producing a hard seam.
  for (let x = 0, section = 0; x < zone.width; x += WIDTH, section++) {
    for (const [name, depth] of LAYERS) {
      const y = name === 'surface' ? oy : oy + bottom;
      const image = scene.add.image(ox + x, y, 'coral-native-' + name)
        .setOrigin(0).setFlipX(section % 2 === 1).setDepth(depth);
      pieces.push(image);
    }
    // Continue the seabed below the map without stretching its bottom row.
    // The strip is 81 native pixels tall and alternates vertically at joins.
    for (let y = 0, row = 0; y < 540; y += 81, row++) {
      pieces.push(scene.add.image(ox + x, oy + zone.height + y, 'coral-native-underfloor')
        .setOrigin(0).setFlipX(section % 2 === 1).setFlipY(row % 2 === 1).setDepth(-12));
    }
  }
  const boxes = [[51,126,79,135],[138,174,162,183],[154,160,178,168],
    [258,188,275,195],[278,159,307,176],[340,220,376,231],
    [387,228,404,235],[399,185,420,194],[454,135,479,144],
    [463,154,493,162],[482,190,517,203]];
  const fish = boxes.map(([l,t,r,b], i) => {
    const x = ox + WIDTH * 2 + (l+r)/2, y = oy + bottom + (t+b)/2;
    const sprite = scene.add.image(x,y,'tiled-coral-fish-'+i).setDepth(-6);
    return { sprite, x, y, phase: i*1.7 };
  });
  const air = scene.add.graphics().setDepth(1);
  function update(wx, wy, time = 0) {
    for (const {sprite,x,y,phase} of fish) {
      const t = time*.0005 + phase;
      sprite.setPosition(Math.round(x + Math.sin(t)*14), Math.round(y + Math.sin(t*1.7)*3));
      sprite.setFlipX(Math.cos(t)<0);
    }
    air.clear();
    const left = Math.max(ox,wx-500), right = Math.min(ox+zone.width,wx+500);
    for (let i=0;i<55;i++) {
      const x = ox + ((i*173+47) % zone.width);
      if (x<left || x>right) continue;
      const y = oy + ((i*97+31-time*.006) % (zone.height-30) + zone.height-30) % (zone.height-30);
      air.fillStyle(0xaff0f2,.25).fillRect(Math.round(x+Math.sin(time*.0005+i)*3),Math.round(y),1,1);
    }
  }
  return {update, floorAt: () => bottom + 250, destroy() {
    pieces.forEach(o=>o.destroy()); fish.forEach(o=>o.sprite.destroy()); air.destroy();
  }};
}
