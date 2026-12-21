import assert from 'node:assert/strict';
import { EMOTES, IDLE_EMOTES, emoteFrame } from '../js/explore/emote-manifest.js';

for (const [name, spec] of Object.entries(EMOTES)) {
  assert.ok(spec.duration >= 1000 && spec.duration <= 3000, name);
  assert.ok(spec.fps > 0 && spec.frames.length > 0, name);
  for (const frame of spec.frames) {
    assert.ok(frame.column >= 0 && frame.column < 12 && frame.row >= 0 && frame.row < 13, name);
    assert.ok(emoteFrame(frame) >= 0 && emoteFrame(frame) < 156, name);
  }
}
for (const choices of Object.values(IDLE_EMOTES)) {
  for (const name of choices) assert.ok(EMOTES[name], name);
}
console.log('Explore emote manifest passed.');
