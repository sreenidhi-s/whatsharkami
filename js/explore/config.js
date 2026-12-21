export const EXPLORE_CONFIG = Object.freeze({
  width: 480,
  height: 270,
  pixelArt: true,
  antialias: false,
  roundPixels: true,
  playerSpeed: 72,
  playerAcceleration: 140,
  playerDeceleration: 110,
  playerRadius: 9,
  arrivalDistance: 3,
  bobAmplitude: 1.5,
  bobFrequency: 0.004,
  cameraLag: 0.08,
  floorDepth: 20,
  rayCount: 5,
  bubbleSpeed: 12,
  sharkNoticeRadius: 44,
  sharkInteractionRadius: 36,
  sharkWidth: 38,
  sharkHeight: 32,
  sharkOutline: 2,
  sharkNoticeSlowdown: 0.25,
  sharkWanderSpeed: 8,
  sharkWanderRange: 65,
  sharkWanderFrequency: 0.45,
  sharkLeapInterval: 8,
  sharkLeapDuration: 0.8,
  sharkLeapHeight: 18,
  bubbleCount: 14,
  regionWidth: 1440,
  regionHeight: 540,
  layerSpeeds: Object.freeze({ far: 0.2, mid: 0.5, near: 1, front: 1.3 }),
  // Preview colours for the supplied flattened reference.
  regionTints: Object.freeze({
    'eastern-pacific': 0xb3d8ce, caribbean: 0xffffff,
    'coral-reef': 0xb5fff0, 'open-blue': 0x94baff,
    'kelp-forest': 0xb1cead, arctic: 0xc8eaff, 'deep-sea': 0x647cae
  }),
  palette: Object.freeze({
    navy: 0x13375e, plum: 0x825c6c, cream: 0xfff2f2,
    mint: 0xbdf0cf, pink: 0xf7c6dc, lavender: 0xcfc2f7
  })
});
