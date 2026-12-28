import * as Phaser from 'phaser';
import { bindPlayerInput } from './input.js';
import { createPlayerState, stepPlayer } from './player.js';
import { SHARKS } from '../sharks.js';
import { createSharkState, stepShark, nearestShark } from './shark-behavior.js';
import { resolveWorldPosition, streamedRegions } from './world.js';
import { preloadEastern, createEasternRenderer, createSwimmer, animateSwimmer } from './eastern-scene.js';
import { preloadCaribbean, createCaribbeanRenderer } from './caribbean-scene.js';
import { preloadTiledCoral, createTiledCoral } from './tiled-coral-scene.js';
import { preloadOpenBlue, createOpenBlueRenderer } from './open-blue-scene.js';
import { preloadRegionalScenes, createRegionalScene } from './regional-scenes.js';
import { preloadAmbientFish } from './ambient-fish.js';
import { preloadWorldWater, createWorldWater } from './world-water.js';
import { preloadEmotes, createEmoteController } from './emotes.js';
import { preloadJellyfish, createJellyfish } from './jellyfish.js';

class OceanScene extends Phaser.Scene {
  constructor(options) {
    super({ key: 'ExplorePlay' });
    Object.assign(this, options);
    this.chunks = new Map();
  }
  preload() {
    this.load.image('water-reference', 'assets/explore/ocean-world.png');
    preloadEastern(this);
    preloadCaribbean(this);
    preloadTiledCoral(this);
    preloadOpenBlue(this);
    preloadRegionalScenes(this);
    preloadAmbientFish(this);
    preloadWorldWater(this);
    preloadEmotes(this);
    preloadJellyfish(this);
  }
  create() {
    this.worldWater=createWorldWater(this);
    this.emotes=createEmoteController(this);
    const location = this.progress.location;
    const saved = this.zones.find(z => z.id === location?.id);
    this.zone = saved || this.zones.find(z => z.id === 'eastern-pacific');
    this.player = createPlayerState(this.zone, this.settings);
    if (saved && location.x >= 0 && location.x < saved.width && location.y >= 0 && location.y < saved.height - this.settings.floorDepth) {
      this.player.x = location.x;
      this.player.y = location.y;
    }
    this.avatar = this.add.graphics().setDepth(5);
    this.avatar.fillStyle(0x7ddbe7).fillRect(-7, -5, 14, 10).fillRect(-5, -7, 10, 14);
    this.avatar.lineStyle(2, 0x13375e).strokeRect(-7, -5, 14, 10);
    this.avatar.fillStyle(0xffffff).fillRect(-4, -4, 3, 2);
    {
      const swimmer = createSwimmer(this, this.playerShark || 'thresher', this.avatar.x, this.avatar.y, 5);
      if (swimmer) { this.avatar.destroy(); this.avatar = swimmer; }
    }
    const minX = Math.min(...this.zones.map(z => z.worldPosition.x));
    const minY = Math.min(...this.zones.map(z => z.worldPosition.y));
    const maxX = Math.max(...this.zones.map(z => z.worldPosition.x + z.width));
    const maxY = Math.max(...this.zones.map(z => z.worldPosition.y + z.height));
    this.cameras.main.setBounds(minX, minY, maxX - minX, maxY - minY);
    this.placeAvatar();
    this.cameras.main.startFollow(this.avatar, true, this.settings.cameraLag, this.settings.cameraLag);
    this.enterRegion(this.zone);
    this.progress.locate(this.zone.id, this.player.x, this.player.y);
    this.inputBinding = bindPlayerInput(this.game.canvas, target => {
      this.player.target = target;
      this.targetWorld = true;
    }, this.cameras.main, point => {
      const actors = [...this.chunks.values()].flatMap(c => c.actors);
      const pos = this.worldPlayer();
      const found = nearestShark(actors.map(a => a.worldState), point || pos, this.settings.sharkInteractionRadius);
      if (!found) return false;
      this.encounter(found.id);
      return true;
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.inputBinding?.destroy();
      this.emotes?.destroy();
    });
    this.onReady(null, this.zone.id);
  }
  loadPortrait(id, done) {
    const key = 'portrait-' + id;
    if (this.textures.exists(key)) { if (done) queueMicrotask(done); return; }
    if (!SHARKS[id]) return;
    this.loadingPortraits ||= new Map();
    if (this.loadingPortraits.has(id)) {
      if (done) this.loadingPortraits.get(id).push(done);
      return;
    }
    this.loadingPortraits.set(id, done ? [done] : []);
    this.load.image(key, SHARKS[id].image);
    this.load.once('filecomplete-image-' + key, () => {
      const callbacks = this.loadingPortraits.get(id) || [];
      this.loadingPortraits.delete(id);
      callbacks.forEach(callback => callback());
    });
    const failed = file => {
      if (file.key !== key) return;
      this.loadingPortraits.delete(id);
      this.load.off('loaderror', failed);
    };
    this.load.on('loaderror', failed);
    if (!this.load.isLoading()) this.load.start();
  }
  worldPlayer() {
    return { x: this.zone.worldPosition.x + this.player.x, y: this.zone.worldPosition.y + this.player.y };
  }
  placeAvatar(time = 0) {
    const p = this.worldPlayer();
    this.avatar.setPosition(Math.round(p.x), Math.round(p.y + Math.sin(time * this.settings.bobFrequency) * this.settings.bobAmplitude));
    this.avatar.setFlipX?.(this.player.facing < 0);
  }
  enterRegion(zone) {
    this.zone = zone;
    {
      const minX=Math.min(...this.zones.map(z=>z.worldPosition.x));
      const minY=Math.min(...this.zones.map(z=>z.worldPosition.y));
      const maxX=Math.max(...this.zones.map(z=>z.worldPosition.x+z.width));
      const maxY=Math.max(...this.zones.map(z=>z.worldPosition.y+z.height));
      this.cameras.main.setBounds(minX,minY,maxX-minX,maxY-minY);
    }
    this.progress.visit(zone.id);
    const wanted = streamedRegions(zone);
    for (const [id, chunk] of this.chunks) {
      if (!wanted.has(id)) {
        chunk.renderer?.destroy();
        chunk.jellyfish?.destroy();
        chunk.actors.forEach(actor => {
          this.emotes?.remove(actor.art);
          if (chunk.renderer) { actor.art?.destroy(); actor.outline?.destroy(); }
        });
        chunk.objects.forEach(obj => obj.destroy());
        if (this.textures.exists('water-' + id)) this.textures.remove('water-' + id);
        this.chunks.delete(id);
      }
    }
    for (const id of wanted) {
      if (!this.chunks.has(id)) this.loadChunk(this.zones.find(z => z.id === id));
    }
    this.onRegion?.(zone.id);
  }
  loadChunk(zone) {
    if (!zone) return;
    const jellyfish = createJellyfish(this, zone);
    if (['eastern-pacific','caribbean','coral-reef','open-blue','kelp-forest','deep-sea','arctic'].includes(zone.id)) {
      const renderer = zone.id === 'eastern-pacific' ? createEasternRenderer(this, zone) :
        zone.id === 'caribbean' ? createCaribbeanRenderer(this, zone) :
        zone.id === 'open-blue' ? createOpenBlueRenderer(this,zone) :
        zone.id === 'coral-reef' ? createTiledCoral(this,zone) : createRegionalScene(this,zone);
      const actors = zone.spawnPoints.map((spawn,index) => {
        const state=createSharkState(spawn,this.settings,index);
        const worldState={id:state.id,x:zone.worldPosition.x+state.x,y:zone.worldPosition.y+state.y};
        const art=createSwimmer(this,state.id,worldState.x,worldState.y);
        const outline=this.add.graphics().setDepth(3);
        if (art) this.emotes?.register(art,state.id);
        return {state,art,outline,worldState};
      });
      this.chunks.set(zone.id,{zone,renderer,actors,jellyfish,objects:[]});
      const p=this.worldPlayer();
      renderer.update(p.x,p.y);
      return;
    }
    const { x, y } = zone.worldPosition;
    const { width, height, regionTints, floorDepth, bubbleCount } = this.settings;
    // Unfinished regions share the same water field as the authored scenes.
    const objects = [];
    // Pixel habitats sit at the seabed, keeping the swimming path open.
    const habitat = this.add.graphics().setDepth(-5);
    const colors = { arctic: 0x9ccdd5, 'coral-reef': 0xe694a2, 'kelp-forest': 0x499c83, 'deep-sea': 0x30486e };
    habitat.fillStyle(colors[zone.id] ?? 0x477f8a, 0.8);
    for (let i = 0; !zone.connections.down && i < 38; i++) {
      const px = x + i * width / 38;
      const h = 3 + (i * 13 % 12);
      habitat.fillRect(px, y + height - floorDepth - h, 5 + i % 5, h + floorDepth);
    }
    objects.push(habitat);
    const detail = this.add.graphics().setDepth(-4);
    // Deterministic pixel scenery stays at the bottom of each habitat.
    const floor = y + zone.height - floorDepth;
    for (let i = 0; !zone.connections.down && i < 24; i++) {
      const px = x + 18 + i * (zone.width - 36) / 24;
      const h = 8 + (i * 17 % 22);
      if (zone.id === 'coral-reef') {
        detail.fillStyle(i % 2 ? 0xf7a6b8 : 0xffae5c);
        detail.fillRect(px, floor - h, 3, h);
        detail.fillRect(px - 5, floor - h + 4, 4, 3);
        detail.fillRect(px - 5, floor - h, 3, 7);
        detail.fillRect(px + 2, floor - h + 8, 6, 3);
      } else if (zone.id === 'kelp-forest') {
        detail.fillStyle(i % 2 ? 0x489b78 : 0x78b98c);
        for (let j = 0; j < h; j += 4) detail.fillRect(px + Math.round(Math.sin(j / 5) * 3), floor - j, 3, 5);
      } else if (zone.id === 'arctic') {
        detail.fillStyle(0xb4dce6);
        detail.fillRect(px, floor - h / 3, 9, h / 3);
        detail.fillRect(px + 3, floor - h / 3 - 3, 5, 4);
      } else {
        detail.fillStyle(i % 2 ? 0x477f8a : 0x588e96);
        detail.fillRect(px, floor - 3 - i % 5, 7 + i % 4, 4 + i % 5);
      }
    }
    objects.push(detail);
    for (let i = 0; i < bubbleCount; i++) {
      const b = this.add.graphics().setDepth(-2);
      const r = 2 + i % 3;
      b.lineStyle(1, 0xbceefa, 0.65).strokeRect(-r, -r, r * 2, r * 2);
      b.setPosition(x + (i * 83 + 19) % zone.width, y + (i * 47 + 21) % zone.height);
      objects.push(b);
    }
    const actors = zone.spawnPoints.map((spawn, index) => {
      const state = createSharkState(spawn, this.settings, index);
      const art = createSwimmer(this,spawn.shark,x+state.x,y+state.y) ||
        this.add.rectangle(x+state.x,y+state.y,24,16,0x825c6c).setDepth(2);
      const outline = this.add.graphics().setDepth(3);
      if (art) this.emotes?.register(art,state.id);
      objects.push(art, outline);
      const worldState = { id: state.id, x: x + state.x, y: y + state.y };
      return { state, art, outline, worldState };
    });
    this.chunks.set(zone.id, { zone, objects, actors, jellyfish });
  }
  moveTo(zone, x, y) {
    this.player = { ...this.player, x, y, vx: 0, vy: 0, target: null };
    this.targetWorld = false;
    this.enterRegion(zone);
    this.placeAvatar();
    this.cameras.main.centerOn(this.avatar.x, this.avatar.y);
    this.progress.locate(zone.id, x, y);
  }
  fastTravel(id) {
    const zone = this.zones.find(z => z.id === id);
    if (!zone || !this.progress.visited.has(id)) return false;
    this.moveTo(zone, zone.arrivalPoint.x, zone.arrivalPoint.y);
    return true;
  }
  encounter(id) {
    const actor = [...this.chunks.values()].flatMap(c => c.actors).find(a => a.state.id === id);
    if (actor?.art) this.emotes?.trigger(actor.art, 'sparkle');
    this.onEncounter?.(id);
  }
  update(time, delta) {
    if (!this.player || !this.inputBinding) return;
    const dt = Math.min(delta, 50) / 1000;
    const input = this.inputBinding.direction();
    if (this.targetWorld && this.player.target) {
      this.player.target = { x: this.player.target.x - this.zone.worldPosition.x, y: this.player.target.y - this.zone.worldPosition.y };
      this.targetWorld = false;
    }
    // Allow crossing open edges while retaining the usual closed-edge bounds.
    stepPlayer(this.player, input, this.zone, this.settings, dt, true);
    const p = this.zone.worldPosition;
    const resolved = resolveWorldPosition(this.zones, this.zone, p.x + this.player.x, p.y + this.player.y, this.settings.playerRadius, this.settings.floorDepth);
    if (resolved.zone !== this.zone) this.enterRegion(resolved.zone);
    this.player.x = resolved.x - this.zone.worldPosition.x;
    this.player.y = resolved.y - this.zone.worldPosition.y;
    const current = this.chunks.get(this.zone.id);
    if (current?.renderer) {
      const floor = current.renderer.floorAt(this.player.x) - this.settings.playerRadius;
      if (this.player.y > floor) { this.player.y = floor; this.player.vy = 0; }
      resolved.y = this.zone.worldPosition.y + this.player.y;
    }
    if (resolved.zone.worldPosition !== p) this.progress.locate(this.zone.id, this.player.x, this.player.y);
    if (this.player.target && resolved.zone.worldPosition !== p) {
      this.player.target = { x: this.player.target.x + p.x - this.zone.worldPosition.x, y: this.player.target.y + p.y - this.zone.worldPosition.y };
    }
    this.placeAvatar(time);
    this.worldWater?.update(resolved.x,resolved.y);
    if (!this.lastSave || time - this.lastSave > 1500) {
      this.progress.locate(this.zone.id, this.player.x, this.player.y);
      this.lastSave = time;
    }
    for (const chunk of this.chunks.values()) {
      chunk.renderer?.update(resolved.x,resolved.y,time);
      chunk.jellyfish?.update(time);
      const local = { x: resolved.x - chunk.zone.worldPosition.x, y: resolved.y - chunk.zone.worldPosition.y };
      for (const { state, art, outline, worldState } of chunk.actors) {
        stepShark(state, local, chunk.zone, this.settings, dt);
        worldState.x = chunk.zone.worldPosition.x + state.x;
        worldState.y = chunk.zone.worldPosition.y + state.y;
        art.setPosition(Math.round(worldState.x), Math.round(worldState.y));
        art.setFlipX?.(state.facing < 0);
        if (art.anims) animateSwimmer(art,state);
        if (art) {
          const view = this.cameras.main.worldView;
          const visible = Phaser.Geom.Rectangle.Contains(view, art.x, art.y);
          this.emotes?.update(art, state, time, visible);
        }
        outline.clear();
        if (state.noticed) outline.lineStyle(2, 0xbdf0cf).strokeRect(worldState.x - art.displayWidth / 2, worldState.y - art.displayHeight / 2, art.displayWidth, art.displayHeight);
      }
    }
  }
}

export function mountExplore(parent, options) {
  if (!parent) throw new Error('Missing Explore container');
  let disposed = false;
  const scene = new OceanScene({ ...options, settings: options.config, onReady: (...args) => { if (!disposed) options.onReady?.(...args); } });
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent, width: options.config.width, height: options.config.height,
    backgroundColor: '#13375e', pixelArt: true, antialias: false, roundPixels: true,
    scale: { mode: Phaser.Scale.NONE, width: options.config.width, height: options.config.height }, scene: [scene]
  });
  // Keep one world pixel square at every viewport aspect ratio. The canvas
  // changes its logical size instead of stretching a fixed 480 × 270 frame.
  const resizeViewport = () => {
    const rect=parent.getBoundingClientRect();
    if (!rect.width || !rect.height || !game.isBooted) return;
    const scale=2;
    game.scale.resize(Math.max(1,Math.round(rect.width/scale)),Math.max(1,Math.round(rect.height/scale)));
  };
  const observer=new ResizeObserver(resizeViewport);
  observer.observe(parent);
  game.events.once(Phaser.Core.Events.READY,resizeViewport);
  return {
    fastTravel(id) { return scene.fastTravel(id); },
    pause() { if (scene.sys.isActive()) scene.scene.pause(); },
    resume() { if (scene.sys.isPaused()) scene.scene.resume(); },
    interact(id) { if ([...scene.chunks.values()].some(c => c.actors.some(a => a.state.id === id))) scene.encounter(id); },
    destroy() { disposed = true; observer.disconnect(); scene.inputBinding?.destroy(); game.destroy(true); parent.replaceChildren(); }
  };
}
