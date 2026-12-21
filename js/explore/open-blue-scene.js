// Runtime textures prepared from the licensed, numbered CraftPix layers.
// Scenery is decorative. Movement and shark state remain in the world simulation.
const LAYERS = [
  ['surface', -25, 0.10],
  ['distant-rock', -19, 0.35],
  ['sand', -12, 0.65],
  ['reef-edges', -6, 0.85],
  ['fish', -3, 0.45]
];

export function preloadOpenBlue(scene) {
  for (const [name] of LAYERS) {
    scene.load.image('open-blue-' + name, 'assets/explore/open-blue/' + name + '.png');
  }
  for (const name of ['shipwreck', 'wreck-particles', 'wreck-bubbles']) {
    scene.load.image('open-blue-' + name, 'assets/explore/open-blue/' + name + '.png');
  }
}

export function createOpenBlueRenderer(scene, zone) {
  const { x, y } = zone.worldPosition;
  const layers = LAYERS.map(([name, depth, factor]) => ({
    factor,
    image: scene.add.image(x, y, 'open-blue-' + name).setOrigin(0).setDepth(depth)
  }));
  // One landmark at a fixed world position. It never repeats with the scenery.
  const wreckX = x + 760;
  const wreck = scene.add.image(wreckX, y + zone.height - 259, 'open-blue-shipwreck')
    .setOrigin(0, 0).setDepth(-5);
  const particles = ['wreck-particles', 'wreck-bubbles'].map((name, i) =>
    scene.add.image(wreckX, y + 115, 'open-blue-' + name).setOrigin(0).setDepth(-2 + i * 0.1));

  const update = worldX => {
    // Bounded offsets keep the feathered edges inside the transition areas.
    const cameraOffset = Math.max(-48, Math.min(48, (worldX - x - zone.width / 2) * 0.075));
    for (const { image, factor } of layers) {
      image.setX(Math.round(x + cameraOffset * (1 - factor)));
    }
  };
  return {
    update,
    floorAt: () => zone.height - scene.settings.floorDepth,
    destroy() {
      layers.forEach(({ image }) => image.destroy());
      wreck.destroy();
      particles.forEach(image => image.destroy());
    }
  };
}
