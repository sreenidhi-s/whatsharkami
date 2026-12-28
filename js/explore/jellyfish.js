// Gentle ambient life in the open ocean, reef shallows and deep water.
const HABITATS = {
  caribbean: 3, 'open-blue': 5, 'coral-reef': 3, 'deep-sea': 2
};

export function preloadJellyfish(scene) {
  scene.load.spritesheet('explore-jellyfish', 'assets/explore/jellyfish/swim.png', {
    frameWidth: 16, frameHeight: 20
  });
}

export function createJellyfish(scene, zone) {
  const count = HABITATS[zone.id] || 0;
  if (!scene.anims.exists('jellyfish-swim')) scene.anims.create({
    key: 'jellyfish-swim', frames: scene.anims.generateFrameNumbers('explore-jellyfish', { start: 0, end: 4 }),
    frameRate: 5, repeat: -1
  });
  const swimmers = Array.from({ length: count }, (_, i) => {
    const x = zone.worldPosition.x + zone.width * (i + 1) / (count + 1);
    const y = zone.worldPosition.y + 100 + (i * 79 % Math.max(1, zone.height - 200));
    const sprite = scene.add.sprite(x, y, 'explore-jellyfish', 0).setDepth(-1)
      .setScale(zone.id === 'coral-reef' ? 1 : i % 3 === 0 ? 1 : 2)
      .setAlpha(zone.id === 'coral-reef' ? 0.7 : 0.85).play('jellyfish-swim');
    return { sprite, x, y, phase: i * 2.1 };
  });
  return {
    update(time) {
      for (const { sprite, x, y, phase } of swimmers) {
        sprite.setPosition(Math.round(x + Math.sin(time * 0.0003 + phase) * 25),
          Math.round(y + Math.cos(time * 0.00065 + phase) * 12));
      }
    },
    destroy() { swimmers.forEach(({ sprite }) => sprite.destroy()); }
  };
}
