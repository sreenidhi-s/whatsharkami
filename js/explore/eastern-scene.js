// Native 480 × 270 tiles. All layers share the generator's world coordinates.
export const EASTERN = Object.freeze({
  width: 2880, height: 810, tileWidth: 480, tileHeight: 270,
  layers: ['water', 'distant', 'terrain', 'foreground']
});

export const SHARK_FRAMES = Object.freeze({
  whale: [80,32], thresher: [64,24], greatwhite: [56,28], tiger: [56,24],
  greenland: [56,24], wobbegong: [56,20], hammerhead: [48,24],
  nurse: [48,20], tangerine: [48,20], goblin: [48,20], lemon: [44,20],
  epaulette: [40,14], spinner: [40,18], cookiecutter: [24,10]
});

export function preloadEastern(scene) {
  for (const layer of EASTERN.layers) for (let x=0;x<6;x++) for (let y=0;y<3;y++) {
    scene.load.image(`ep-${layer}-${x}-${y}`, `assets/explore/eastern-pacific/${layer}/${x}-${y}.png`);
  }
  for (const [id,[frameWidth,frameHeight]] of Object.entries(SHARK_FRAMES)) {
    scene.load.spritesheet('swim-'+id,`assets/explore/sharks/shark-${id}-swim.png`,{frameWidth,frameHeight});
  }
  scene.load.json('ep-manifest','assets/explore/eastern-pacific/manifest.json');
  for(let i=0;i<3;i++) scene.load.image('ep-fish-'+i,`assets/explore/eastern-pacific/shared/fish-${i}.png`);
}

export function createEasternRenderer(scene, zone) {
  const tiles = new Map();
  const life = [];
  const shimmer = scene.add.graphics().setDepth(9);
  for(let group=0;group<10;group++) for(let fish=0;fish<5;fish++) {
    const x=zone.worldPosition.x+90+group*280+fish*13;
    const y=zone.worldPosition.y+160+(group*79%350)+Math.sin(fish*2)*9;
    const sprite=scene.add.image(x,y,'ep-fish-'+group%3).setDepth(-3).setScale(.65);
    life.push({sprite,x,y,phase:group*2+fish*.5});
  }
  const meta = scene.cache.json.get('ep-manifest');
  const floorAt = x => {
    const i = Math.max(0, Math.min(meta.floor.length-1, Math.floor(x / meta.floorStep)));
    const next = Math.min(i+1,meta.floor.length-1);
    const t = Math.max(0, Math.min(1,x/meta.floorStep-i));
    return meta.floor[i]*(1-t)+meta.floor[next]*t;
  };
  const update = (worldX,worldY,time=0) => {
    shimmer.clear();
    const left=Math.max(zone.worldPosition.x,worldX-300);
    const right=Math.min(zone.worldPosition.x+zone.width,worldX+300);
    const top=zone.worldPosition.y;
    for(let x=Math.floor(left/90)*90;x<right;x+=90) {
      const drift=Math.round(Math.sin(time*.0003+x)*5);
      shimmer.fillStyle(0xb4f5d9,.035);
      shimmer.fillPoints([{x:x+drift,y:top},{x:x+22+drift,y:top},
        {x:x+100+drift,y:top+480},{x:x+66+drift,y:top+480}],true);
    }
    for(let i=0;i<32;i++) {
      const x=left+((i*73+Math.floor(time*.009))%Math.max(1,right-left));
      const y=worldY-135+((i*41+Math.floor(time*.006))%270);
      if(y>=top && y<top+zone.height) shimmer.fillStyle(0xa8ebda,.35).fillRect(x,y,1,1);
    }
    for(const {sprite,x,y,phase} of life) {
      sprite.setPosition(Math.round(x+Math.sin(time*.0005+phase)*24),Math.round(y+Math.sin(time*.001+phase)*3));
      sprite.setFlipX(Math.cos(time*.0005+phase)<0);
    }
    const localX=worldX-zone.worldPosition.x, localY=worldY-zone.worldPosition.y;
    const wanted=new Set();
    for(let x=0;x<6;x++) for(let y=0;y<3;y++) {
      // Keep one extra tile around the camera for smooth streaming.
      if(Math.abs((x+.5)*480-localX)>960 || Math.abs((y+.5)*270-localY)>540) continue;
      const key=x+'-'+y; wanted.add(key);
      if(tiles.has(key)) continue;
      const depths=[-30,-20,-5,8];
      const objects=EASTERN.layers.flatMap((layer,i)=>layer==='water'?[]:[
        scene.add.image(zone.worldPosition.x+x*480,zone.worldPosition.y+y*270,`ep-${layer}-${x}-${y}`)
          .setOrigin(0).setDepth(depths[i])]);
      tiles.set(key,objects);
    }
    for(const [key,objects] of tiles) if(!wanted.has(key)) {
      objects.forEach(o=>o.destroy()); tiles.delete(key);
    }
  };
  return {update, floorAt, destroy(){shimmer.destroy();life.forEach(o=>o.sprite.destroy());for(const objects of tiles.values()) objects.forEach(o=>o.destroy());tiles.clear();}};
}

export function createSwimmer(scene,id,x,y,depth=2) {
  if(!scene.textures.exists('swim-'+id)) return null;
  const key='swim-loop-'+id;
  if(!scene.anims.exists(key)) scene.anims.create({key,frames:[0,1,2,3].map(frame=>({key:'swim-'+id,frame})),frameRate:5,repeat:-1});
  return scene.add.sprite(x,y,'swim-'+id,0).setDepth(depth).play(key);
}

export function animateSwimmer(sprite,state) {
  if(!sprite?.active) return;
  if(state.noticed) { sprite.anims.stop(); sprite.setFrame(6); }
  else if(!sprite.anims.isPlaying) sprite.play('swim-loop-'+state.id);
  sprite.setFlipX(state.facing<0);
}
