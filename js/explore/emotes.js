import { EMOTES, IDLE_EMOTES, emoteFrame } from './emote-manifest.js';

export function preloadEmotes(scene) {
  scene.load.spritesheet('explore-emotes', 'assets/explore/emotes/bubble-emotes.png', {
    frameWidth: 16, frameHeight: 16
  });
}

const cooldown = () => 8000 + Math.random() * 12000;

// Works with any actor exposing a position and optional displayHeight.
export function createEmoteController(scene) {
  const entries = new Map();
  let lastTime = 0;
  function register(actor, id) {
    if (entries.has(actor)) return;
    const sprite = scene.add.sprite(0, 0, 'explore-emotes', 0)
      .setDepth(12).setVisible(false).setScale(1);
    entries.set(actor, { sprite, id, next: 4000 + Math.random() * 12000,
      active: null, started: 0, noticed: false, pending: null });
  }
  function trigger(actor, name) {
    const entry = entries.get(actor);
    if (entry && EMOTES[name]) {
      entry.pending = name;
      const view = scene.cameras.main.worldView;
      if (view.contains(actor.x, actor.y)) update(actor, {}, lastTime, true);
    }
  }
  function update(actor, state, time, visible) {
    lastTime = time;
    const entry = entries.get(actor);
    if (!entry) return;
    const { sprite } = entry;
    const justNoticed = Boolean(state?.noticed) && !entry.noticed;
    entry.noticed = visible && Boolean(state?.noticed);
    if (justNoticed && visible) entry.pending ||= 'exclamation';
    if (state?.noticed && entry.active === 'exclamation' &&
        time - entry.started >= EMOTES.exclamation.duration) entry.pending ||= 'speech';
    if (!visible) {
      sprite.setVisible(false);
      entry.active = null;
      entry.pending = null;
      return;
    }
    if (entry.pending) {
      entry.active = entry.pending;
      entry.pending = null;
      entry.started = time;
      entry.next = time + cooldown();
    } else if (!entry.active && time >= entry.next) {
      const choices = IDLE_EMOTES[entry.id] || ['question'];
      entry.active = choices[Math.floor(Math.random() * choices.length)];
      entry.started = time;
      entry.next = time + cooldown();
    }
    if (!entry.active) { sprite.setVisible(false); return; }
    const spec = EMOTES[entry.active];
    const age = time - entry.started;
    if (age >= spec.duration) {
      entry.active = null;
      sprite.setVisible(false);
      return;
    }
    const fade = Math.min(1, age / 180, (spec.duration - age) / 200);
    const frame = spec.frames[Math.floor(age * spec.fps / 1000) % spec.frames.length];
    const height = actor.displayHeight || 16;
    sprite.setFrame(emoteFrame(frame)).setPosition(Math.round(actor.x),
      Math.round(actor.y - height / 2 - 8 - Math.sin(age / 260) * 1.5 + (1 - fade) * 4))
      .setAlpha(Math.max(0, fade)).setVisible(true);
  }
  function remove(actor) { entries.get(actor)?.sprite.destroy(); entries.delete(actor); }
  return { register, trigger, update, remove, destroy() { for (const actor of entries.keys()) remove(actor); } };
}
