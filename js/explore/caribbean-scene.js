// Caribbean tiles share the Eastern Pacific's native world-pixel coordinates.
export const CARIBBEAN = Object.freeze({width:1440,height:810,tileWidth:480,tileHeight:270,
  layers:['water','distant','terrain','foreground']});

export function preloadCaribbean(scene) {
  for(const layer of CARIBBEAN.layers) for(let x=0;x<3;x++) for(let y=0;y<3;y++)
    scene.load.image(`ca-${layer}-${x}-${y}`,`assets/explore/caribbean/${layer}/${x}-${y}.png`);
  for(let i=0;i<3;i++) scene.load.image('ca-fish-'+i,`assets/explore/caribbean/shared/fish-${i}.png`);
  for(let i=0;i<4;i++) scene.load.image('ca-grass-'+i,`assets/explore/caribbean/shared/seagrass-${i}.png`);
  scene.load.json('ca-manifest','assets/explore/caribbean/manifest.json');
}

export function createCaribbeanRenderer(scene,zone) {
  const tiles=new Map(),life=[],plants=[];
  const meta=scene.cache.json.get('ca-manifest');
  const ox=zone.worldPosition.x,oy=zone.worldPosition.y;
  for(const [x,y,index] of meta.grassRoots || []) {
    const sprite=scene.add.image(ox+x,oy+y,'ca-grass-'+index).setOrigin(0,1).setDepth(8);
    plants.push(sprite);
  }
  const floorAt=x=>{
    const f=Math.max(0,Math.min(meta.floor.length-1,x/meta.floorStep));
    const i=Math.floor(f),t=f-i;
    return meta.floor[i]*(1-t)+meta.floor[Math.min(i+1,meta.floor.length-1)]*t;
  };
  for(let group=0;group<7;group++) for(let i=0;i<5;i++) {
    const x=ox+120+group*185+i*10,y=oy+180+(group*67%330)+Math.sin(i*2)*7;
    life.push({sprite:scene.add.image(x,y,'ca-fish-'+group%3).setDepth(-3).setScale(.7),
      x,y,phase:group*2+i*.5});
  }
  const update=(worldX,worldY,time=0)=>{
    const lx=worldX-ox,ly=worldY-oy,wanted=new Set();
    for(let x=0;x<3;x++) for(let y=0;y<3;y++) {
      if(Math.abs((x+.5)*480-lx)>960 || Math.abs((y+.5)*270-ly)>540) continue;
      const key=x+'-'+y;wanted.add(key);
      if(!tiles.has(key)) tiles.set(key,CARIBBEAN.layers.flatMap((layer,i)=>layer==='water'?[]:[
        scene.add.image(ox+x*480,oy+y*270,`ca-${layer}-${key}`).setOrigin(0).setDepth([-30,-20,-5,8][i])]));
    }
    for(const [key,objects] of tiles) if(!wanted.has(key)) {
      objects.forEach(o=>o.destroy());tiles.delete(key);
    }
    for(const {sprite,x,y,phase} of life) {
      sprite.setPosition(Math.round(x+Math.sin(time*.00055+phase)*22),Math.round(y+Math.sin(time*.001+phase)*3));
      sprite.setFlipX(Math.cos(time*.00055+phase)<0);
    }
    plants.forEach((sprite,i)=>sprite.setRotation(Math.sin(time*.001+i*1.7)*.035));
  };
  return {update,floorAt,destroy(){plants.forEach(o=>o.destroy());life.forEach(o=>o.sprite.destroy());for(const a of tiles.values())a.forEach(o=>o.destroy());tiles.clear();}};
}
