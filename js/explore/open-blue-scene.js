import { createAmbientFish } from './ambient-fish.js';

// Runtime textures prepared from the licensed, numbered CraftPix layers.
// Scenery is decorative. Movement and shark state remain in the world simulation.
const LAYERS = [
  ['surface', -25], ['distant', -19], ['floor', -12], ['foreground', -6]
];

export function preloadOpenBlue(scene) {
  for (const [name] of LAYERS) {
    scene.load.image('open-blue-native-' + name, 'assets/explore/regions/open-blue/' + name + '-world.png');
  }
  for (const name of ['shipwreck', 'wreck-particles', 'wreck-bubbles']) {
    scene.load.image('open-blue-' + name, 'assets/explore/open-blue/' + name + '.png');
  }
}

export function createOpenBlueRenderer(scene, zone) {
  const { x, y } = zone.worldPosition;
  const layers = LAYERS.map(([name, depth]) =>
    scene.add.image(x, y, 'open-blue-native-' + name).setOrigin(0).setDepth(depth));
  // One landmark at a fixed world position. It never repeats with the scenery.
  const wreckX = x + 760;
  const wreck = scene.add.image(wreckX, y + zone.height - 259, 'open-blue-shipwreck')
    .setOrigin(0, 0).setDepth(-5);
  const particles = ['wreck-particles', 'wreck-bubbles'].map((name, i) =>
    scene.add.image(wreckX, y + 115, 'open-blue-' + name).setOrigin(0).setDepth(-2 + i * 0.1));

  const fish=createAmbientFish(scene,zone,7);
  const update = (wx,wy,time=0) => fish.update(time);
  return {
    update,
    floorAt: () => zone.height - scene.settings.floorDepth,
    destroy() {
      layers.forEach(image => image.destroy());
      fish.destroy();
      wreck.destroy();
      particles.forEach(image => image.destroy());
    }
  };
}
