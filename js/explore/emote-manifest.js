// The sheet uses 16 × 16 cells. Alternate rows contain the same symbols without bubbles.
const sequence = (row, first, count = 3, fps = 5, duration = 1500) => ({
  frames: Array.from({ length: count }, (_, i) => ({ column: first + i, row })),
  fps, duration
});

export const EMOTES = Object.freeze({
  exclamation: sequence(8, 0),
  question: sequence(8, 3),
  heart: sequence(6, 0),
  sweat: sequence(2, 6),
  anger: sequence(6, 9),
  sleep: sequence(4, 6),
  music: sequence(0, 6),
  speech: sequence(10, 3),
  sparkle: sequence(10, 6, 3, 6, 2500)
});

// Calm idle choices follow the existing species movement and personality.
export const IDLE_EMOTES = Object.freeze({
  whale: ['heart', 'music'], thresher: ['question', 'music'],
  hammerhead: ['question', 'heart'], nurse: ['sleep', 'music'],
  lemon: ['heart', 'music'], cookiecutter: ['question', 'music'],
  epaulette: ['question', 'music'], greenland: ['sleep', 'question'],
  spinner: ['music', 'heart'], tangerine: ['music', 'heart'],
  greatwhite: ['question', 'anger'], tiger: ['question', 'anger'],
  goblin: ['question', 'sweat'], wobbegong: ['sleep', 'question']
});

export function emoteFrame({ column, row }) { return row * 12 + column; }
